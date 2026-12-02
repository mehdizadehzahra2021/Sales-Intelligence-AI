import { useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import "./app.css";

const API_URL = "http://localhost:3001";
const CHART_COLORS = ["#6689ff", "#35d6a0", "#a88bff", "#48c8e8", "#ffbd69"];

type Sale = {
  date?: string;
  region: string;
  product: string;
  units_sold: number;
  unit_price: number;
  unit_cost: number;
};

type ProductStat = {
  product: string;
  revenue: number;
  profit: number;
  unitsSold: number;
};

type RegionStat = {
  region: string;
  revenue: number;
  profit: number;
};

type MonthlyStat = {
  month: string;
  revenue: number;
  profit: number;
};

type Analysis = {
  totalRecords: number;
  revenue: number;
  cost: number;
  profit: number;
  profitMargin: number;
  byProduct: ProductStat[];
  byRegion: RegionStat[];
  monthly: MonthlyStat[];
};

type Message = {
  role: "user" | "assistant";
  text: string;
};

type Page = "overview" | "chat";

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      row.push(field.trim());
      field = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field.trim());

      if (row.some(value => value !== "")) rows.push(row);

      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  row.push(field.trim());
  if (row.some(value => value !== "")) rows.push(row);

  return rows;
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function parseNumber(value: string, field: string, rowNumber: number): number {
  const cleaned = value.trim().replace(/,/g, "").replace(/[$€£]/g, "");
  const number = Number(cleaned);

  if (cleaned === "" || !Number.isFinite(number) || number < 0) {
    throw new Error(`Invalid ${field} in CSV row ${rowNumber}.`);
  }

  return number;
}

function parseSalesCSV(text: string): Sale[] {
  const rows = parseCSV(text);

  if (rows.length < 2) {
    throw new Error("CSV must contain a header and at least one data row.");
  }

  const headers = rows[0].map(normalizeHeader);

  function column(row: string[], aliases: string[]): string {
    const index = aliases
      .map(alias => headers.indexOf(normalizeHeader(alias)))
      .find(index => index >= 0);

    return index === undefined ? "" : (row[index] ?? "");
  }

  const required = [
    ["units_sold", "units sold", "units", "quantity"],
    ["unit_price", "unit price", "price"],
    ["unit_cost", "unit cost", "cost"],
  ];

  for (const aliases of required) {
    if (!aliases.some(alias => headers.includes(normalizeHeader(alias)))) {
      throw new Error(`CSV is missing a required column: ${aliases[0]}`);
    }
  }

  return rows.slice(1).map((row, index) => ({
    date: column(row, ["date", "sale_date", "sale date"]),
    region: column(row, ["region", "area", "territory"]) || "Unknown",
    product: column(row, ["product", "product_name", "product name"]) || "Unknown",
    units_sold: parseNumber(
      column(row, ["units_sold", "units sold", "units", "quantity"]),
      "units_sold",
      index + 2
    ),
    unit_price: parseNumber(
      column(row, ["unit_price", "unit price", "price"]),
      "unit_price",
      index + 2
    ),
    unit_cost: parseNumber(
      column(row, ["unit_cost", "unit cost", "cost"]),
      "unit_cost",
      index + 2
    ),
  }));
}

function normalizeAnalysis(input: any): Analysis {
  let value = input;

  for (let i = 0; i < 8; i++) {
    if (typeof value === "string") {
      try {
        value = JSON.parse(value);
        continue;
      } catch {
        break;
      }
    }

    if (Array.isArray(value)) {
      if (value.length !== 1) break;
      value = value[0];
      continue;
    }

    if (!value || typeof value !== "object") break;

    if (
      value.revenue !== undefined ||
      value.totalRevenue !== undefined ||
      value.total_records !== undefined ||
      value.totalRecords !== undefined
    ) {
      break;
    }

    const wrapper = ["data", "result", "output", "analysis"].find(
      key => value[key] !== undefined && value[key] !== null
    );

    if (!wrapper) break;
    value = value[wrapper];
  }

  if (!value || typeof value !== "object") {
    throw new Error("The backend returned an invalid analysis response.");
  }

  const num = (v: any) => {
    const result = Number(v ?? 0);
    return Number.isFinite(result) ? result : 0;
  };

  const revenue = num(value.revenue ?? value.totalRevenue ?? value.total_revenue);
  const cost = num(value.cost ?? value.totalCost ?? value.total_cost);
  const profit = num(
    value.profit ?? value.totalProfit ?? value.total_profit ?? revenue - cost
  );

  const productRows =
    value.byProduct ?? value.revenueByProduct ?? value.revenue_by_product ?? [];
  const regionRows =
    value.byRegion ?? value.revenueByRegion ?? value.revenue_by_region ?? [];
  const monthlyRows =
    value.monthly ?? value.monthlyPerformance ?? value.monthly_performance ?? [];

  return {
    totalRecords: num(
      value.totalRecords ?? value.total_records ?? value.rowsReceived
    ),
    revenue,
    cost,
    profit,
    profitMargin: num(
      value.profitMargin ??
        value.profit_margin ??
        (revenue > 0 ? (profit / revenue) * 100 : 0)
    ),
    byProduct: Array.isArray(productRows)
      ? productRows.map((item: any) => ({
          product: String(item.product ?? item.name ?? "Unknown"),
          revenue: num(item.revenue),
          profit: num(item.profit),
          unitsSold: num(item.unitsSold ?? item.units_sold),
        }))
      : [],
    byRegion: Array.isArray(regionRows)
      ? regionRows.map((item: any) => ({
          region: String(item.region ?? item.name ?? "Unknown"),
          revenue: num(item.revenue),
          profit: num(item.profit),
        }))
      : [],
    monthly: Array.isArray(monthlyRows)
      ? monthlyRows.map((item: any) => ({
          month: String(item.month ?? item.name ?? item.period ?? "Unknown"),
          revenue: num(item.revenue),
          profit: num(item.profit),
        }))
      : [],
  };
}

function money(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

function extractAnswer(value: any): string {
  let current = value;

  for (let i = 0; i < 6; i++) {
    if (typeof current === "string") {
      try {
        current = JSON.parse(current);
        continue;
      } catch {
        return current;
      }
    }

    if (Array.isArray(current)) {
      if (current.length === 1) {
        current = current[0];
        continue;
      }
      return JSON.stringify(current);
    }

    if (!current || typeof current !== "object") {
      return String(current ?? "No answer returned.");
    }

    const answer =
      current.answer ??
      current.response ??
      current.text ??
      current.output ??
      current.message;

    if (typeof answer === "string") return answer;

    const wrapper = ["data", "result"].find(
      key => current[key] !== undefined && current[key] !== null
    );

    if (!wrapper) return JSON.stringify(current, null, 2);
    current = current[wrapper];
  }

  return typeof current === "string"
    ? current
    : JSON.stringify(current, null, 2);
}

function formatMonth(value: string): string {
  const match = value.match(/^(\d{4})-(\d{1,2})$/);

  if (!match) return value;

  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);

  return date.toLocaleDateString("en-US", {
    month: "short",
    year: "2-digit",
  });
}

export default function App() {
  const fileInput = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [page, setPage] = useState<Page>("overview");
  const [fileName, setFileName] = useState("");
  const [sales, setSales] = useState<Sale[]>([]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(
    "Upload a CSV file to analyze your sales."
  );
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId] = useState(() => `sales-${Date.now()}`);

  const topProducts = useMemo(
    () =>
      [...(analysis?.byProduct ?? [])].sort(
        (a, b) => b.revenue - a.revenue
      ),
    [analysis]
  );

  const topRegions = useMemo(
    () =>
      [...(analysis?.byRegion ?? [])].sort(
        (a, b) => b.revenue - a.revenue
      ),
    [analysis]
  );

  const costProfit = useMemo(() => {
    if (!analysis) return [];

    return [
      { name: "Cost", value: Math.max(0, analysis.cost) },
      { name: "Profit", value: Math.max(0, analysis.profit) },
    ].filter(item => item.value > 0);
  }, [analysis]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setStatus("Reading CSV and running analysis...");
    setAnalysis(null);
    setSales([]);
    setMessages([]);
    setFileName(file.name);

    try {
      const text = await file.text();
      const parsedSales = parseSalesCSV(text);
      setSales(parsedSales);

      const response = await fetch(`${API_URL}/api/sales/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          sales: parsedSales,
          sessionId,
        }),
      });

      const body = await response.json();

      if (!response.ok || body.success === false) {
        throw new Error(body.error ?? "Sales analysis failed.");
      }

      const normalized = normalizeAnalysis(body);

      if (normalized.totalRecords === 0 && parsedSales.length > 0) {
        normalized.totalRecords = parsedSales.length;
      }

      setAnalysis(normalized);
      setStatus("Analysis complete");
      setPage("overview");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error";
      setStatus(`Error: ${message}`);
    } finally {
      setLoading(false);
      event.target.value = "";
    }
  }

  async function handleAsk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!question.trim() || asking) return;

    if (!analysis) {
      setMessages(previous => [
        ...previous,
        {
          role: "assistant",
          text: "Please upload and analyze a CSV file first.",
        },
      ]);
      return;
    }

    const askedQuestion = question.trim();

    setMessages(previous => [
      ...previous,
      { role: "user", text: askedQuestion },
    ]);
    setQuestion("");
    setAsking(true);

    try {
      const response = await fetch(`${API_URL}/api/sales/advisor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: askedQuestion,
          sessionId,
          fileName,
          sales,
          analysis,
        }),
      });

      const body = await response.json();

      if (!response.ok || body.success === false) {
        throw new Error(
          body.error ?? "AI Sales Assistant request failed."
        );
      }

      setMessages(previous => [
        ...previous,
        { role: "assistant", text: extractAnswer(body) },
      ]);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error";

      setMessages(previous => [
        ...previous,
        { role: "assistant", text: `Error: ${message}` },
      ]);
    } finally {
      setAsking(false);
    }
  }


  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span style={{ color: "#7897ff" }}>◈</span> Sales Intelligence
        </div>

        <div>
          <p className="eyebrow" style={{ padding: "0 12px", marginBottom: 12 }}>
            WORKSPACE
          </p>

          <nav className="sidebar-nav">
            <button
              type="button"
              className={`sidebar-link ${page === "overview" ? "active" : ""}`}
              onClick={() => setPage("overview")}
            >
              <span aria-hidden="true">▦</span>
              Overview
            </button>

            <button
              type="button"
              className={`sidebar-link ${page === "chat" ? "active" : ""}`}
              onClick={() => setPage("chat")}
            >
              <span aria-hidden="true">✧</span>
              AI Chat
            </button>
          </nav>
        </div>

        <div
          style={{
            marginTop: "auto",
            padding: 14,
            border: "1px solid #283752",
            borderRadius: 13,
            background: "#111c30",
          }}
        >
          <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700 }}>
            Sales data
          </p>
          <p className="muted" style={{ margin: "0 0 14px", fontSize: 11 }}>
            {fileName || "No CSV uploaded yet"}
          </p>
          <button
            type="button"
            className="primary-button"
            style={{ width: "100%", padding: "10px 8px", fontSize: 12 }}
            onClick={() => fileInput.current?.click()}
            disabled={loading}
          >
            {loading ? "Analyzing..." : "+ Upload CSV"}
          </button>
        </div>

        <div className="muted" style={{ padding: "0 10px", fontSize: 11 }}>
          AI-powered sales analytics
        </div>
      </aside>

      <main className="main-content">
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          hidden
        />

        {page === "overview" ? (
          <section className="dashboard page-content active">
            <header className="dashboard-header">
              <div>
                <p className="eyebrow">SALES INTELLIGENCE / OVERVIEW</p>
                <h1>Sales Overview</h1>
                <p className="muted">
                  Monitor revenue, profitability, and sales performance.
                </p>
              </div>

              <button
                type="button"
                className="primary-button"
                onClick={() => fileInput.current?.click()}
                disabled={loading}
              >
                {loading ? "Analyzing..." : "↑ Upload CSV"}
              </button>
            </header>

            <div className="status-line">
              <span
                className={`status-dot ${
                  analysis ? "status-dot-success" : ""
                }`}
              />
              <span>{status}</span>
              {fileName && <span className="file-name">· {fileName}</span>}
            </div>

            <section className="kpi-grid">
              <article className="kpi-card">
                <p>Total Revenue</p>
                <h2>{analysis ? money(analysis.revenue) : "—"}</h2>
                <p className="muted" style={{ marginTop: 9, fontSize: 11 }}>
                  Total sales value
                </p>
              </article>

              <article className="kpi-card">
                <p>Total Profit</p>
                <h2 style={{ color: "#5be0ad" }}>
                  {analysis ? money(analysis.profit) : "—"}
                </h2>
                <p className="muted" style={{ marginTop: 9, fontSize: 11 }}>
                  Revenue minus cost
                </p>
              </article>

              <article className="kpi-card">
                <p>Total Cost</p>
                <h2>{analysis ? money(analysis.cost) : "—"}</h2>
                <p className="muted" style={{ marginTop: 9, fontSize: 11 }}>
                  Total recorded cost
                </p>
              </article>

              <article className="kpi-card">
                <p>Profit Margin</p>
                <h2 style={{ color: "#8ca6ff" }}>
                  {analysis ? `${analysis.profitMargin.toFixed(2)}%` : "—"}
                </h2>
                <p className="muted" style={{ marginTop: 9, fontSize: 11 }}>
                  Profit as a share of revenue
                </p>
              </article>
            </section>

            <section className="charts-grid">
              <article className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Product Performance</h3>
                    <p className="muted">
                      Revenue and profit by product
                    </p>
                  </div>
                </div>

                <div className="chart-container">
                  {true ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={topProducts}
                        margin={{ top: 12, right: 8, left: 0, bottom: 34 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="product"
                          angle={-20}
                          textAnchor="end"
                          interval={0}
                          height={58}
                        />
                        <YAxis tickFormatter={value => money(Number(value))} />
                        <Tooltip
                          formatter={(value) => money(Number(value))}
                          contentStyle={{
                            background: "#10192b",
                            border: "1px solid #354665",
                            borderRadius: 10,
                          }}
                        />
                        <Legend />
                        <Bar
                          dataKey="revenue"
                          name="Revenue"
                          fill="#6689ff"
                          radius={[5, 5, 0, 0]}
                        />
                        <Bar
                          dataKey="profit"
                          name="Profit"
                          fill="#35d6a0"
                          radius={[5, 5, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="empty-state">
                      Upload a CSV to see product performance.
                    </p>
                  )}
                </div>

                {topProducts.length > 0 && (
                  <p className="chart-insight">
                    Leading product:{" "}
                    <strong>{topProducts[0].product}</strong>
                    {" · "}Revenue:{" "}
                    <strong>{money(topProducts[0].revenue)}</strong>
                  </p>
                )}
              </article>

              <article className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Regional Performance</h3>
                    <p className="muted">
                      Compare revenue and profit by region
                    </p>
                  </div>
                </div>

                <div className="chart-container">
                  {topRegions.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={topRegions}
                        layout="vertical"
                        margin={{ top: 8, right: 18, left: 8, bottom: 8 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          horizontal={false}
                        />
                        <XAxis
                          type="number"
                          tickFormatter={value => money(Number(value))}
                        />
                        <YAxis
                          type="category"
                          dataKey="region"
                          width={78}
                        />
                        <Tooltip
                          formatter={(value) => money(Number(value))}
                        />
                        <Legend />
                        <Bar
                          dataKey="revenue"
                          name="Revenue"
                          fill="#6689ff"
                          radius={[0, 5, 5, 0]}
                        />
                        <Bar
                          dataKey="profit"
                          name="Profit"
                          fill="#35d6a0"
                          radius={[0, 5, 5, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="empty-state">
                      Upload a CSV to see regional performance.
                    </p>
                  )}
                </div>

                {topRegions.length > 0 && (
                  <p className="chart-insight">
                    Leading region: <strong>{topRegions[0].region}</strong>
                    {" · "}Revenue:{" "}
                    <strong>{money(topRegions[0].revenue)}</strong>
                  </p>
                )}
              </article>

              <article className="panel panel-wide">
                <div className="panel-heading">
                  <div>
                    <h3>Revenue & Profit Trend</h3>
                    <p className="muted">
                      Monthly performance from the analysis results
                    </p>
                  </div>
                </div>

                <div className="chart-container chart-container-tall">
                  {analysis?.monthly.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={analysis.monthly}
                        margin={{ top: 12, right: 18, left: 8, bottom: 8 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                          dataKey="month"
                          tickFormatter={formatMonth}
                        />
                        <YAxis tickFormatter={value => money(Number(value))} />
                        <Tooltip
                          formatter={(value) => money(Number(value))}
                          labelFormatter={label => formatMonth(String(label))}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="revenue"
                          name="Revenue"
                          stroke="#6689ff"
                          strokeWidth={3}
                          activeDot={{ r: 6 }}
                          dot={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="profit"
                          name="Profit"
                          stroke="#35d6a0"
                          strokeWidth={3}
                          activeDot={{ r: 6 }}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="empty-state">
                      Monthly data isn't available in the analysis response.
                      Check whether n8n returns the monthly performance array
                      and valid dates are present in the CSV.
                    </p>
                  )}
                </div>
              </article>

              <article className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Revenue Breakdown</h3>
                    <p className="muted">
                      How total revenue is split between cost and profit
                    </p>
                  </div>
                </div>

                <div className="chart-container">
                  {costProfit.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={costProfit}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="46%"
                          innerRadius={65}
                          outerRadius={100}
                          paddingAngle={4}
                          stroke="none"
                        >
                          {costProfit.map((item, index) => (
                            <Cell
                              key={item.name}
                              fill={CHART_COLORS[index]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value) => money(Number(value))}
                        />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="empty-state">
                      Upload a CSV to see the revenue breakdown.
                    </p>
                  )}
                </div>

                <p className="chart-insight">
                  {analysis
                    ? `Revenue: ${money(analysis.revenue)} · Cost + profit: ${money(
                        analysis.cost + analysis.profit
                      )}`
                    : "Cost and profit breakdown will appear after analysis."}
                </p>
              </article>

              <article className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Sales Highlights</h3>
                    <p className="muted">
                      Key facts from the current analysis
                    </p>
                  </div>
                </div>

                {analysis ? (
                  <div style={{ display: "grid", gap: 16, paddingTop: 8 }}>
                    <div>
                      <p className="muted" style={{ margin: "0 0 5px" }}>
                        Records analyzed
                      </p>
                      <h2 style={{ margin: 0, color: "#f1f5ff" }}>
                        {money(analysis.totalRecords)}
                      </h2>
                    </div>
                    <div>
                      <p className="muted" style={{ margin: "0 0 5px" }}>
                        Products represented
                      </p>
                      <h2 style={{ margin: 0, color: "#f1f5ff" }}>
                        {analysis.byProduct.length}
                      </h2>
                    </div>
                    <div>
                      <p className="muted" style={{ margin: "0 0 5px" }}>
                        Regions represented
                      </p>
                      <h2 style={{ margin: 0, color: "#f1f5ff" }}>
                        {analysis.byRegion.length}
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="suggestion-button"
                      onClick={() => {
                        setPage("chat");
                        setQuestion(
                          "Summarize the sales performance and give me the most important business recommendations."
                        );
                      }}
                    >
                      Ask AI for recommendations →
                    </button>
                  </div>
                ) : (
                  <p className="empty-state">
                    Upload your sales data to see key highlights.
                  </p>
                )}
              </article>
            </section>
          </section>
        ) : (
          <section className="dashboard page-content active">
            <header className="dashboard-header">
              <div>
                <p className="eyebrow">SALES INTELLIGENCE / AI ASSISTANT</p>
                <h1>AI Sales Assistant</h1>
                <p className="muted">
                  Ask questions about the sales analysis and explore your data.
                </p>
              </div>

              <button
                type="button"
                className="suggestion-button"
                onClick={() => setPage("overview")}
              >
                ← Back to Overview
              </button>
            </header>

            <div className="status-line">
              <span
                className={`status-dot ${
                  analysis ? "status-dot-success" : ""
                }`}
              />
              {analysis
                ? `Analysis ready${fileName ? ` · ${fileName}` : ""}`
                : "Upload a CSV file before asking questions."}
            </div>

            <section className="panel assistant-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">AI SALES ASSISTANT</p>
                  <h3>What would you like to know?</h3>
                  <p className="muted">
                    Ask about product performance, regional sales, profit, or
                    business opportunities.
                  </p>
                </div>
              </div>

              <div className="suggested-questions">
                {[
                  "Which product generated the most revenue?",
                  "Which region performed best?",
                  "Summarize the sales and profit performance.",
                  "How can we improve our profit margin?",
                ].map(item => (
                  <button
                    type="button"
                    className="suggestion-button"
                    key={item}
                    onClick={() => setQuestion(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="chat-messages">
                {messages.length === 0 ? (
                  <div className="empty-state">
                    <div>
                      <div style={{ fontSize: 30, marginBottom: 12 }}>✧</div>
                      <strong style={{ color: "#dfe8ff" }}>
                        Your AI sales analyst
                      </strong>
                      <p className="muted">
                        {analysis
                          ? "Choose a suggested question or type your own below."
                          : "Upload a CSV first, then ask questions about your sales."}
                      </p>
                    </div>
                  </div>
                ) : (
                  messages.map((message, index) => (
                    <div
                      className={`chat-message ${message.role}`}
                      key={`${index}-${message.role}`}
                    >
                      <strong>
                        {message.role === "user" ? "You" : "AI Sales Analyst"}
                      </strong>
                      <p>{message.text}</p>
                    </div>
                  ))
                )}

                {asking && (
                  <div className="chat-message">
                    <strong>AI Sales Analyst</strong>
                    <p>Analyzing your question...</p>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <form className="question-form" onSubmit={handleAsk}>
                <input
                  value={question}
                  onChange={event => setQuestion(event.target.value)}
                  placeholder="Ask about revenue, products, regions, or profit..."
                  aria-label="Ask a question about sales"
                  disabled={asking}
                />
                <button
                  type="submit"
                  className="primary-button"
                  disabled={asking || !question.trim()}
                >
                  {asking ? "Thinking..." : "Send ↗"}
                </button>
              </form>
              <p className="muted" style={{ marginBottom: 0, fontSize: 11 }}>
                Answers are generated through your existing AI assistant
                workflow.
              </p>
            </section>
          </section>
        )}
      </main>
    </div>
  );
}

