Sales Intelligence AI

An AI-assisted sales analytics platform that combines an interactive dashboard, a backend API, n8n workflow automation, and local LLM integration to support data-driven business decisions.

## Dashboard Preview

### Dashboard Overview

![Dashboard Overview](./dashboard-overview.png.png)

### Dashboard Details

![Dashboard Deatils](./dashbord-details.png.png)
An interactive sales analytics dashboard with an AI-assisted conversational interface.
Project Overview

Sales Intelligence AI is designed to help users explore sales performance, visualize business metrics, and interact with sales information through an AI-assisted interface.

The project combines a web-based dashboard with backend services and workflow automation. Its architecture is intended to support future extensions such as automated reporting, sales question answering, and AI-powered business insights.

Key Features

Interactive sales analytics dashboard
Revenue, cost, and profit visualization
Product and regional sales analysis
CSV-based sales data analysis
Backend API built with Node.js and Express
AI-assisted business question interface
Local LLM integration using Ollama
n8n workflow exports for automation and extensibility
Feature availability depends on the current implementation and configuration of each component.

Technology Stack

Frontend

React
TypeScript
Vite
Recharts
CSS
Backend

Node.js
Express
TypeScript
REST API
AI and Automation

n8n for workflow automation
Ollama for local language model integration
JSON for workflow export and portability
Development Tools

Git and GitHub
npm
Docker (for containerization as the deployment setup is developed)
System Architecture

The project is organized into four main layers.

1. Frontend — User Interface

The frontend provides the dashboard, interactive charts, sales metrics, and the interface for asking business questions.

It is built with React and TypeScript and uses Recharts to visualize sales data.

2. Backend — API Layer

The backend is built with Node.js and Express. It provides API endpoints for communication with the frontend and handles server-side processing.

The backend acts as the integration layer between the user interface and the relevant data-processing or AI services.

3. n8n — Workflow Automation

n8n provides a visual workflow automation environment for connecting data processing, business logic, and AI services.

The exported workflow JSON files are stored in the workflows/ directory.

These workflows can be imported into an n8n instance, reviewed, configured, and executed. Depending on the workflow, additional credentials, environment variables, or service connections may be required.

4. AI Layer — Language Model Integration

The project explores local LLM integration through Ollama to support AI-assisted business interactions.

A language model can interpret questions and generate natural-language responses. Reliable numerical analysis, however, requires the application to provide the model with the relevant sales data and validated calculations.

Repository Structure

Sales-Intelligence-AI/

├── frontend/

│   └── React dashboard application

├── backend/

│   └── Express API

├── workflows/

│   ├── sales-csv-analysis.json

│   ├── business-advisor.json

│   └── README.md

├── .gitignore

├── package.json

└── README.md

The workflow filenames shown above are examples. Update them if your actual filenames are different.

Getting Started

Prerequisites

Install the following tools before running the project:

Node.js and npm
Git
n8n, if you want to run the automation workflows
Ollama and a compatible local model, if you want to use local LLM functionality
1. Clone the Repository

git clone https://github.com/mehdizadehzahra2021/Sales-Intelligence-AI.git

cd Sales-Intelligence-AI

2. Start the Backend

Open a terminal:

cd backend

npm install

npx tsx src/server.ts

The backend is expected to run on port 3001 according to the current development setup.

3. Start the Frontend

Open a second terminal from the project root:

cd frontend

npm install

npm run dev

Open the local URL displayed by Vite, typically:

http://localhost:5173

4. Import n8n Workflows

Open your n8n instance.
Create or open a workflow.
Use the workflow import option to import a JSON file from the workflows/ directory.
Review the imported nodes and connections.
Configure any required credentials, environment variables, and service URLs.
Test the workflow before using it with the dashboard.
5. Configure Ollama

If the AI features use a local Ollama instance:

Install and start Ollama.
Download a compatible model.
Verify that the model is available locally.
Configure the relevant backend or n8n node to connect to the Ollama service.
The exact model name and connection settings depend on your local configuration.
