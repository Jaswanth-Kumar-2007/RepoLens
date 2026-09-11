# 🔭 RepoLens

> A GitHub organization and repository intelligence dashboard for exploring open-source activity, contributors, repositories, and pull requests.

## 📌 About

**RepoLens** is a web application that uses the GitHub API to provide a simple and interactive way to explore GitHub organizations and their repositories.

Instead of manually navigating through multiple GitHub pages, the application brings useful information into a single dashboard.

The project is being built as a learning and portfolio project while exploring **React, TypeScript, REST APIs, and frontend application architecture**.

## ✨ Planned Features

### Organization Overview

* Search for a GitHub organization
* View organization information
* Public repository count
* Organization profile and description

### 📦 Repository Explorer

* List repositories belonging to an organization
* Repository description
* Stars
* Forks
* Primary programming language
* Open issues
* Last updated information
* Sort and filter repositories

### 👥 Contributors

* View top contributors
* Contribution counts
* Contributor profiles
* Contributor avatars

### 🔀 Pull Requests

* View recent pull requests
* Open and closed PRs
* PR author
* PR status
* Creation and update dates
* Repository-specific PR exploration

### 📊 Dashboard

The application will provide visual summaries of repository and contribution activity to make the information easier to understand.

## 🛠️ Tech Stack

### Frontend

* React
* TypeScript
* Vite
* CSS / Tailwind CSS

### API

* GitHub REST API

### Planned

* Node.js
* Express
* Firebase
* Docker

> AI features are intentionally not part of the initial version. The first goal is to build a solid React + API application.

## 🏗️ Initial Architecture

```text
┌──────────────────────┐
│       React UI       │
│     TypeScript       │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│    GitHub REST API   │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Organization / Repo  │
│ Contributors / PRs   │
└──────────────────────┘
```

As the project grows, authenticated GitHub requests will be moved behind a backend so that private API credentials are not exposed in the frontend.

## 🚀 Getting Started

### Prerequisites

Make sure you have installed:

* Node.js
* npm
* Git

### Installation

Clone the repository:

```bash
git clone https://github.com/<your-username>/opensource-radar.git
```

Move into the project directory:

```bash
cd opensource-radar
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

The application will then be available at the local development URL shown by Vite.

## 🔐 GitHub API

The application uses the GitHub REST API to retrieve organization and repository information.

During development, API usage and GitHub rate limits will be taken into consideration.

A GitHub token should **never be hard-coded into frontend source code**.

When authenticated requests are introduced, the token will be stored securely on the server side using environment variables.

## 🗺️ Roadmap

* [ ] React project setup
* [ ] Organization search
* [ ] Organization overview
* [ ] Repository explorer
* [ ] Repository details
* [ ] Contributor dashboard
* [ ] Pull request explorer
* [ ] Filtering and sorting
* [ ] Pagination
* [ ] Charts and activity visualization
* [ ] Responsive UI
* [ ] Backend API proxy
* [ ] Secure GitHub token handling
* [ ] Caching
* [ ] Testing
* [ ] Deployment

## 🎯 Project Goals

The main goals of this project are to:

* Build a practical React + TypeScript application
* Learn how to work with real-world REST APIs
* Understand API data fetching and state management
* Practice reusable React components
* Handle loading, errors, pagination and rate limits
* Build a polished portfolio project
* Gradually evolve the application into a larger full-stack project

## 📚 Learning Focus

This project is being developed alongside learning:

```text
React
  ↓
TypeScript
  ↓
REST APIs
  ↓
GitHub API
  ↓
Frontend Architecture
  ↓
Node + Express
  ↓
Full-Stack Application
```

## 📄 License

This project is currently intended as a personal learning and portfolio project.
