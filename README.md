
<div align="center">

<img src="./public/logo.svg" width="80" alt="TokenLab Logo" />

# TokenLab

### Understand Every Token. Estimate Every Cost.

An intelligent, browser-based LLM token visualization and cost estimation playground built for developers, AI engineers, and prompt enthusiasts.

Explore model pricing, visualize tokenization, analyze context windows, and compare LLMs — all in one unified workspace.

<br/>

[![Live Demo](https://img.shields.io/badge/Live_Demo-6366F1?style=for-the-badge&logo=vercel&logoColor=white)](https://token-lab-five.vercel.app/)
[![OpenRouter](https://img.shields.io/badge/Powered_by-OpenRouter-7356BF?style=for-the-badge&logoColor=white)](https://openrouter.ai/)
[![GitHub](https://img.shields.io/badge/Source_Code-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/swastikjha008-jpg/TokenLab)

<br/>

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-F69220?style=flat-square&logo=pnpm&logoColor=white)

![GitHub Actions](https://github.com/swastikjha008-jpg/TokenLab/actions/workflows/ci.yml/badge.svg)
![Repo Size](https://img.shields.io/github/repo-size/swastikjha008-jpg/TokenLab?style=flat-square&color=6366f1)
![Last Commit](https://img.shields.io/github/last-commit/swastikjha008-jpg/TokenLab?style=flat-square&color=6366f1)
![Stars](https://img.shields.io/github/stars/swastikjha008-jpg/TokenLab?style=flat-square&color=eab308)

</div>

---

## Overview

Large language models process text as tokens, not words. Understanding how prompts are tokenized, how context limits affect usage, and how different models price their tokens is essential when building AI-powered applications.

**TokenLab** simplifies this process through an interactive playground that brings token analysis, model discovery, context management, and cost estimation together.

Whether you're experimenting with prompts, selecting an LLM for your next project, or estimating AI infrastructure expenses, TokenLab helps you make more informed decisions before making an API request.

> No account required. No inference requests. Just transparent token and pricing analysis.

## Live Application

**Website:** [token-lab-five.vercel.app](https://token-lab-five.vercel.app/)

**Playground:** [Launch TokenLab](https://token-lab-five.vercel.app/playground)

---

## Screenshots

### Landing Page

A modern, minimal landing experience introducing the TokenLab ecosystem.

<div align="center">

<img src="./screenshots/01-landing-hero.png" width="100%" alt="TokenLab Landing Page" />

</div>

### Product Preview

<div align="center">

<img src="./screenshots/02-landing-product-preview.png" width="100%" alt="TokenLab Product Preview" />

</div>

### Features Overview

<div align="center">

<img src="./screenshots/03-landing-features.png" width="100%" alt="TokenLab Features" />

</div>

### Prompt Playground

The primary workspace featuring interactive tokenization, context analysis, model comparisons, and cost estimation.

<div align="center">

<img src="./screenshots/05-playground.png" width="100%" alt="TokenLab Prompt Playground" />

</div>

<details>
<summary><b>View complete playground</b></summary>

<br/>

<img src="./screenshots/06-playground-full.png" width="100%" alt="Complete TokenLab Playground" />

</details>

### Analysis Tools

<table>
<tr>
<td width="50%" align="center">

<b>Model Comparison</b>

<img src="./screenshots/07-model-comparison.png" width="100%" alt="Model Comparison" />

</td>
<td width="50%" align="center">

<b>Cost Estimator</b>

<img src="./screenshots/08-cost-estimator.png" width="100%" alt="Cost Estimator" />

</td>
</tr>
<tr>
<td width="50%" align="center">

<b>Context Window</b>

<img src="./screenshots/09-context-window.png" width="100%" alt="Context Window Analysis" />

</td>
<td width="50%" align="center">

<b>Prompt Insights</b>

<img src="./screenshots/10-prompt-insights.png" width="100%" alt="Prompt Insights" />

</td>
</tr>
</table>

### Model Discovery

Browse and select models from the OpenRouter model catalogue.

<img src="./screenshots/11-model-selector.png" width="100%" alt="Model Selector" />

### Tokenization Accuracy

TokenLab explicitly distinguishes verified tokenization from approximate token estimates.

<img src="./screenshots/12-playground-estimated-tokenizer.png" width="100%" alt="Estimated Tokenization" />

### Mobile Experience

<div align="center">

<table>
<tr>
<td align="center" width="50%">

<b>Mobile Landing Page</b>

<img src="./screenshots/13-mobile-landing.png" width="280" alt="Mobile Landing Page" />

</td>
<td align="center" width="50%">

<b>Mobile Playground</b>

<img src="./screenshots/14-mobile-playground.png" width="280" alt="Mobile Playground" />

</td>
</tr>
</table>

</div>

---

## Features

| Feature | Description |
| :--- | :--- |
| **Token Visualization** | Interactive, colour-coded representation of prompt tokens. |
| **Token Counting** | Model-aware tokenization with exact and approximate counting modes. |
| **Model Catalogue** | Discover hundreds of LLMs through OpenRouter. |
| **Cost Estimation** | Calculate estimated input, output, and total inference expenses. |
| **Model Comparison** | Compare token counts, pricing, context limits, and estimated costs across models. |
| **Context Window Analysis** | Monitor context utilization and remaining token capacity. |
| **Prompt Insights** | Analyze characters, words, paragraphs, lines, and potential prompt issues. |
| **Prompt History** | Save and revisit prompts using browser-local storage. |
| **Request Scaling** | Estimate expenses across multiple API requests. |
| **Pricing Updates** | Automatically revalidated model and pricing data with freshness indicators. |
| **Privacy-First Analysis** | Prompt tokenization and analysis take place locally in the browser. |
| **Responsive Interface** | Optimized layouts for desktop and mobile devices. |

---

## Technology Stack

### Frontend

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-FF0055?style=for-the-badge&logo=framer&logoColor=white)
![Lucide](https://img.shields.io/badge/Lucide_Icons-F56565?style=for-the-badge&logoColor=white)

### Backend & Data

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![OpenRouter](https://img.shields.io/badge/OpenRouter_API-7356BF?style=for-the-badge&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3068B7?style=for-the-badge&logo=zod&logoColor=white)
![Tiktoken](https://img.shields.io/badge/js--tiktoken-412991?style=for-the-badge&logoColor=white)
![Decimal.js](https://img.shields.io/badge/Decimal.js-F59E0B?style=for-the-badge&logoColor=white)
![Web Workers](https://img.shields.io/badge/Web_Workers-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

### Testing & Developer Tools

![Vitest](https://img.shields.io/badge/Vitest-729B1B?style=for-the-badge&logo=vitest&logoColor=white)
![Testing Library](https://img.shields.io/badge/Testing_Library-E33332?style=for-the-badge&logo=testinglibrary&logoColor=white)
![ESLint](https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white)

### Deployment & CI

![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)
![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)

---

## Supported Model Providers

TokenLab retrieves model information dynamically through OpenRouter, including models from providers such as:

<div align="center">

![OpenAI](https://img.shields.io/badge/OpenAI-412991?style=for-the-badge&logo=openai&logoColor=white)
![Anthropic](https://img.shields.io/badge/Anthropic-D97757?style=for-the-badge&logo=anthropic&logoColor=white)
![Google](https://img.shields.io/badge/Google-4285F4?style=for-the-badge&logo=google&logoColor=white)
![Meta](https://img.shields.io/badge/Meta-0467DF?style=for-the-badge&logo=meta&logoColor=white)
![DeepSeek](https://img.shields.io/badge/DeepSeek-4D6BFE?style=for-the-badge)
![Mistral](https://img.shields.io/badge/Mistral_AI-FA520F?style=for-the-badge)
![xAI](https://img.shields.io/badge/xAI-000000?style=for-the-badge)
![Qwen](https://img.shields.io/badge/Qwen-615CED?style=for-the-badge)

**And many more through the dynamically updated model catalogue.**

</div>

---

## Core Technical Highlights

### Model-Aware Tokenization

TokenLab uses a tokenizer adapter registry that prioritizes verified model-specific tokenizers before falling back to compatible tokenizers or heuristic estimation.

- Exact tokenization for supported model mappings.
- Approximate tokenization for unsupported models.
- Explicit accuracy indicators.
- Background processing using Web Workers.
- Interactive, colour-coded token segments.

### Dynamic Model Pricing

Model metadata is retrieved through the OpenRouter public Models API.

- Model identifiers and provider information.
- Input and output token pricing.
- Context window capacity.
- Catalogue freshness indicators.
- Hourly server-side cache revalidation.
- Retry handling with exponential backoff and jitter.
- Best-effort fallback to previously retrieved catalogue data.

### Precision Cost Engine

TokenLab uses `decimal.js` for precise pricing arithmetic and to minimize floating-point errors.

The estimated cost is calculated as:

```text
Input Cost  = (Input Tokens × Input Price per 1M) / 1,000,000

Output Cost = (Output Tokens × Output Price per 1M) / 1,000,000

Total Cost  = (Input Cost + Output Cost) × Requests
```

All prices are displayed in USD.

### Privacy by Design

- Prompt analysis happens locally in the browser.
- Prompts are not submitted to external LLM inference APIs.
- Prompt history is stored in browser-local storage.
- No authentication or external database is required.
- Optional API credentials remain server-side.

---

## Getting Started

### Prerequisites

Make sure the following tools are installed:

| Requirement | Version |
| :--- | :--- |
| Node.js | 20.9 or higher |
| pnpm | 10.x |
| Git | Latest stable version |

### 1. Clone the Repository

```bash
git clone https://github.com/swastikjha008-jpg/TokenLab.git
cd TokenLab
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment Variables

For Linux or macOS:

```bash
cp .env.example .env.local
```

For Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Configure the following optional variables:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000

NEXT_PUBLIC_GITHUB_URL=https://github.com/swastikjha008-jpg/TokenLab

OPENROUTER_API_KEY=
```

| Variable | Description | Required |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | Public application URL used for SEO and metadata. | No |
| `NEXT_PUBLIC_GITHUB_URL` | Repository URL used by GitHub navigation buttons. | No |
| `OPENROUTER_API_KEY` | Optional server-side OpenRouter authentication. | No |

> The public OpenRouter model catalogue can be accessed without an API key. Never commit real credentials to `.env.example` or expose private keys using the `NEXT_PUBLIC_` prefix.

### 4. Start Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Production Build

```bash
pnpm build
pnpm start
```

---

## API Reference

TokenLab exposes a server-side endpoint for retrieving normalized model metadata and pricing information.

### Retrieve Models

```http
GET /api/models
```

**Live endpoint:**

https://token-lab-five.vercel.app/api/models

### Query Parameters

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `textOnly` | Boolean string | `true` | Filters the catalogue to text-capable models. |

### Example Requests

```bash
curl "https://token-lab-five.vercel.app/api/models"
```

Retrieve the broader model catalogue:

```bash
curl "https://token-lab-five.vercel.app/api/models?textOnly=false"
```

### Response Metadata

The API provides metadata including:

- Data source
- Currency
- Total model count
- Last updated timestamp
- Cache TTL
- Stale-data indicator
- Skipped model count

### HTTP Status Codes

| Status | Description |
| :--- | :--- |
| `200` | Model catalogue retrieved successfully. |
| `400` | Invalid or unsupported query parameters. |
| `429` | Upstream rate limit exceeded. |
| `500` | Unexpected internal error. |
| `502` | Invalid upstream response. |
| `503` | Model catalogue temporarily unavailable. |

---

## Project Structure

```text
TokenLab/
│
├── app/
│   ├── api/
│   │   └── models/
│   ├── playground/
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
│
├── components/
│   ├── landing/
│   ├── playground/
│   ├── shared/
│   └── ui/
│
├── lib/
│   ├── engines/
│   ├── server/
│   ├── tokenizers/
│   ├── storage.ts
│   └── validation.ts
│
├── hooks/
├── types/
├── data/
│
├── public/
│   └── logos/
│
├── screenshots/
├── scripts/
├── tests/
│   └── live/
│
├── .github/
│   └── workflows/
│
├── .env.example
├── .gitignore
├── package.json
├── pnpm-lock.yaml
├── next.config.ts
├── tsconfig.json
└── vitest.config.mts
```

---

## Testing & Code Quality

TokenLab includes automated tests covering:

- Tokenization and tokenizer adapters.
- Cost calculations.
- Context window calculations.
- Model comparison.
- Model normalization.
- API route behavior.
- Prompt analysis.
- Browser storage.
- Web Worker processing.
- Live OpenRouter integration.

Run the test suite:

```bash
pnpm test
```

Run linting:

```bash
pnpm lint
```

Run TypeScript validation:

```bash
pnpm typecheck
```

Run all production checks:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Continuous integration is configured using GitHub Actions to automatically validate pushes to `main` and pull requests.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Start the development server. |
| `pnpm build` | Generate an optimized production build. |
| `pnpm start` | Start the production server. |
| `pnpm lint` | Run ESLint checks. |
| `pnpm typecheck` | Validate TypeScript types. |
| `pnpm test` | Execute automated tests. |

---

## Deployment

TokenLab is deployed on Vercel using the Next.js application framework.

To deploy your own instance:

1. Fork this repository.
2. Import the repository into Vercel.
3. Select Next.js as the framework preset.
4. Configure optional environment variables.
5. Deploy the application.

<div align="center">

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fswastikjha008-jpg%2FTokenLab)

</div>

---

## Accuracy & Limitations

TokenLab is designed for transparent estimation rather than guaranteed billing predictions.

- Exact tokenization is available only for verified tokenizer mappings.
- Unsupported models use clearly labelled approximate token counts.
- Pricing is based on cached OpenRouter reference data.
- Actual provider billing may vary due to request formatting, caching, reasoning tokens, additional charges, or provider-specific pricing.
- Context analysis represents the supplied prompt and reserved output capacity, not necessarily the complete API request.
- Prompt history remains local to the current browser.

TokenLab does not execute prompts or generate AI responses. It analyzes prompts before inference.

---
## Contributing

Contributions, feature requests, and bug reports are welcome.

1. Fork the repository.
2. Create a feature branch.

```bash
git checkout -b feature/your-feature
```

3. Commit your changes.

```bash
git commit -m "feat: add your feature"
```

4. Push your branch.

```bash
git push origin feature/your-feature
```

5. Open a pull request.

For bugs or suggestions, open an issue in the [GitHub Issues](https://github.com/swastikjha008-jpg/TokenLab/issues) section.

---

## Acknowledgements

- [OpenRouter](https://openrouter.ai/) — Model catalogue and reference pricing.
- [Next.js](https://nextjs.org/) — Application framework.
- [Tiktoken](https://github.com/openai/tiktoken) — Tokenization foundations.
- [Tailwind CSS](https://tailwindcss.com/) — UI styling.
- [Lucide](https://lucide.dev/) — Icon library.
- [Vercel](https://vercel.com/) — Deployment infrastructure.

---

<div align="center">

## Built by Swastik Jha

Full-Stack Developer · DevOps · Web3

**Always Building. Always Learning.**

<br/>

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/swastikjha008-jpg)
[![Portfolio](https://img.shields.io/badge/Portfolio-6366F1?style=for-the-badge&logo=vercel&logoColor=white)](https://hey-swastik.vercel.app/)
[![TokenLab](https://img.shields.io/badge/Explore_TokenLab-0EA5E9?style=for-the-badge&logoColor=white)](https://token-lab-five.vercel.app/)

<br/>

If you find TokenLab useful, consider giving the repository a ⭐.

**Understand your prompts. Optimize your costs. Build smarter.**

<sub>Made with TypeScript, curiosity, and countless tokens.</sub>

</div>
