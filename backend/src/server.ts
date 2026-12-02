import express from "express";
import cors from "cors";

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: "20mb" }));

const ANALYZE_WEBHOOK =
  "http://localhost:5678/webhook/sales-csv-analysis";

const ADVISOR_WEBHOOK =
  "http://localhost:5678/webhook/43e01460-1a17-47c3-865b-8e0bb2d4a3c1/chat";

type Sale = {
  date?: string;
  region: string;
  product: string;
  units_sold: number;
  unit_price: number;
  unit_cost: number;
};

function csvEscape(value: unknown): string {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function salesToCsv(sales: Sale[]): string {
  const headers = [
    "date",
    "region",
    "product",
    "units_sold",
    "unit_price",
    "unit_cost"
  ];

  const lines = sales.map((sale) =>
    [
      sale.date ?? "",
      sale.region ?? "Unknown",
      sale.product ?? "Unknown",
      sale.units_sold,
      sale.unit_price,
      sale.unit_cost
    ].map(csvEscape).join(",")
  );

  return [headers.join(","), ...lines].join("\n");
}

async function readResponse(response: Response): Promise<any> {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`n8n returned non-JSON response: ${text.slice(0, 500)}`);
  }
}

function unwrapAnalysis(value: any): any {
  let current = value;

  for (let i = 0; i < 8; i++) {
    if (typeof current === "string") {
      try {
        current = JSON.parse(current);
        continue;
      } catch {
        break;
      }
    }

    if (Array.isArray(current)) {
      if (current.length !== 1) break;
      current = current[0];
      continue;
    }

    if (!current || typeof current !== "object") break;

    const hasMetrics =
      current.revenue !== undefined ||
      current.totalRevenue !== undefined ||
      current.totalRecords !== undefined;

    if (hasMetrics) break;

    const wrapper = ["data", "result", "output", "analysis"].find(
      (key) => current[key] !== undefined && current[key] !== null
    );

    if (!wrapper) break;
    current = current[wrapper];
  }

  if (!current || typeof current !== "object" || Array.isArray(current)) {
    throw new Error("Could not find a valid analysis object in the n8n response.");
  }

  return current;
}

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "Sales Intelligence API is running." });
});

app.post("/api/sales/analyze", async (req, res) => {
  try {
    const body = req.body ?? {};
    const sales = body.sales as Sale[];
    const fileName = String(body.fileName ?? "sales.csv");

    if (!Array.isArray(sales) || sales.length === 0) {
      return res.status(400).json({
        success: false,
        error: "No sales rows received. Upload a valid CSV file."
      });
    }

    for (let i = 0; i < sales.length; i++) {
      const row = sales[i];

      for (const field of ["units_sold", "unit_price", "unit_cost"] as const) {
        const value = Number(row[field]);

        if (!Number.isFinite(value) || value < 0) {
          return res.status(400).json({
            success: false,
            error: `Invalid ${field} in sales row ${i + 1}.`
          });
        }
      }
    }

    const csv = salesToCsv(sales);
    const form = new FormData();

    form.append(
      "data",
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
      fileName.toLowerCase().endsWith(".csv") ? fileName : `${fileName}.csv`
    );

    const n8nResponse = await fetch(ANALYZE_WEBHOOK, {
      method: "POST",
      body: form
    });

    const responseBody = await readResponse(n8nResponse);

    if (!n8nResponse.ok) {
      return res.status(502).json({
        success: false,
        error: "The n8n analysis workflow returned an error.",
        details: responseBody
      });
    }

    const result = unwrapAnalysis(responseBody);

    const revenue = Number(result.revenue ?? result.totalRevenue ?? 0);
    const cost = Number(result.cost ?? result.totalCost ?? 0);
    const profit = Number(result.profit ?? result.totalProfit ?? revenue - cost);

    const totalRecords = Number(
      result.totalRecords ?? result.total_records ?? sales.length
    );

    const profitMargin = Number(
      result.profitMargin ??
      result.profit_margin ??
      (revenue > 0 ? (profit / revenue) * 100 : 0)
    );

    const byProduct =
      result.byProduct ?? result.revenueByProduct ?? result.revenue_by_product ?? [];

    const byRegion =
      result.byRegion ?? result.revenueByRegion ?? result.revenue_by_region ?? [];

    const monthly =
      result.monthly ?? result.monthlyPerformance ?? result.monthly_performance ?? [];

    if (
      !Number.isFinite(revenue) ||
      !Number.isFinite(cost) ||
      !Number.isFinite(profit) ||
      !Array.isArray(byProduct) ||
      !Array.isArray(byRegion) ||
      !Array.isArray(monthly)
    ) {
      return res.status(502).json({
        success: false,
        error: "n8n returned an invalid analysis structure.",
        receivedFields: Object.keys(result)
      });
    }

    // Return dashboard fields at the top level for React.
    // Keep data as an alias for compatibility with the earlier frontend.
    const analysis = {
      success: true,
      source: "n8n",
      fileName,
      rowsReceived: sales.length,
      totalRecords,
      revenue,
      cost,
      profit,
      profitMargin,
      byProduct,
      byRegion,
      monthly,
      sales: result.sales ?? sales
    };

    return res.json({
      ...analysis,
      data: analysis
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown server error";

    console.error("Sales analysis failed:", message);

    return res.status(502).json({
      success: false,
      error: message
    });
  }
});

app.post("/api/sales/advisor", async (req, res) => {
  try {
    const { question, sessionId, fileName, sales, analysis } = req.body ?? {};

    if (!question || !String(question).trim()) {
      return res.status(400).json({
        success: false,
        error: "Please enter a question."
      });
    }

    const n8nResponse = await fetch(ADVISOR_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chatInput:question,
	question: String(question).trim(),
        sessionId: sessionId ?? "sales-dashboard",
        fileName: fileName ?? "",
        sales: Array.isArray(sales) ? sales : [],
        analysis: analysis ?? {}
      })
    });

    const result = await readResponse(n8nResponse);

    if (!n8nResponse.ok) {
      return res.status(502).json({
        success: false,
        error: "The n8n AI Sales Assistant workflow returned an error.",
        details: result
      });
    }

    return res.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown advisor error";

    console.error("Sales advisor failed:", message);

    return res.status(502).json({
      success: false,
      error: message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Sales Intelligence API running at http://localhost:${PORT}`);
});