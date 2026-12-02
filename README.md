Sales Intelligence AI

## Dashboard Preview

### Dashboard Overview

![Sales Intelligence AI Dashboard Overview](docs/dashboard-overview.png)

### Dashboard Details

![Sales Intelligence AI Dashboard Details](docs/dashboard-details.png)
An interactive sales analytics dashboard with an AI-assisted conversational interface.

Overview

Sales Intelligence AI is a full-stack application designed to help users explore sales data, monitor business performance, and understand key sales metrics through an interactive dashboard.

The application combines a React-based frontend, a Node.js backend API, interactive data visualizations, and an AI-assisted chat interface. It is designed to make sales information easier to understand without requiring users to manually inspect every row of a dataset.

Dashboard Preview

Features

1. Sales Analytics Dashboard

The dashboard presents sales information in a visual and accessible format. It helps users review business performance and identify patterns in their sales data.

Depending on the available dataset and the calculations performed by the application, the dashboard can present information such as:

Total revenue
Total costs
Total profit
Sales performance across products and regions
Sales trends over time
Comparisons between different products or regions
2. Sales Data

The project uses sales data with fields such as:

Date
Region
Product
Units sold
Unit price
Unit cost
These fields provide the basis for calculating business metrics and visualizing sales performance.

3. Interactive Data Visualization

The frontend uses Recharts to display sales information through interactive charts. Visualizations help users understand differences between products, regions, and time periods more easily than by reading raw data alone.

4. AI-Assisted Chat Interface

The application includes a conversational interface where users can enter business-related questions.

The AI integration uses a local language model workflow with Ollama. The interface and integration provide a foundation for asking questions about sales performance in natural language.

Note: AI-generated answers should not be assumed to be fully grounded in the uploaded dataset for every question. The data-grounding and answer reliability are still being verified.

Technology Stack

React — Builds the interactive user interface.
TypeScript — Adds static typing to frontend and backend code.
Vite — Runs the frontend development server and builds the frontend application.
Recharts — Creates interactive sales charts and visualizations.
Node.js — Runs the backend application.
Express — Provides the backend API.
Ollama — Supports local language model integration.
Git and GitHub — Track code changes and host the project repository.
How It Works

The user opens the sales dashboard in a web browser.
The React frontend displays the dashboard interface, metrics, charts, and available interactions.
The frontend communicates with the Node.js and Express backend through HTTP requests.
The backend handles the API operations implemented in the application.
The AI-assisted interface provides a way to enter business questions and interact with the configured AI workflow.
The application displays the resulting information and visualizations in the dashboard.
Getting Started

Prerequisites

Install the following tools before running the application:

Node.js and npm
Git
Ollama and a compatible local model are also needed for AI features that depend on the local model.

Step 1: Clone the Repository

Open a terminal and run:

git clone https://github.com/mehdizadehzahra2021/Sales-Intelligence-AI.git

cd Sales-Intelligence-AI

Step 2: Install Frontend Dependencies

From the project root, run:

cd frontend

npm install

Step 3: Start the Frontend

Run:

npm run dev

Vite will display a local URL in the terminal. The default development URL is usually:

http://localhost:5173

Open that URL in your browser to access the dashboard.

Step 4: Install Backend Dependencies

Open a second terminal and navigate to the project root. Then run:

cd backend

npm install

Step 5: Start the Backend

In the same backend terminal, run:

npx tsx src/server.ts

The backend is configured to listen at:

http://localhost:3001

Keep both the frontend and backend terminals running while using the application.

Step 6: Configure Local AI, If Required

For AI functionality that depends on Ollama, install Ollama, start its local service, and ensure the required model and backend configuration are available.

Any environment variables or AI workflow endpoints required by the implementation must be configured before using the dependent features.

Repository Structure

Sales-Intelligence-AI/

├── backend/

│   ├── src/

│   │   └── server.ts

│   ├── package.json

│   ├── package-lock.json

│   └── tsconfig.json

├── frontend/

│   ├── public/

│   ├── src/

│   │   ├── App.tsx

│   │   ├── App.css

│   │   ├── index.css

│   │   └── main.tsx

│   ├── package.json

│   └── vite.config.ts

├── .gitignore

├── package.json

└── README.md

Author

Zahra Mehdizadeh

GitHub: https://github.com/mehdizadehzahra2021

Project Repository

https://github.com/mehdizadehzahra2021/Sales-Intelligence-AI
