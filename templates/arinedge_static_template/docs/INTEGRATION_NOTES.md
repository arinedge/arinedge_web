# Integration Notes

## Angular integration

Move the shell into Angular as:

```text
src/app/layout/topbar.component.ts
src/app/layout/sidebar.component.ts
src/app/pages/intelligence-dashboard.component.ts
src/styles/arinedge-template.scss
```

Use `ngx-echarts` or direct ECharts wrappers for charts.

## Next.js integration

Move files into:

```text
src/app/dashboard/page.tsx
src/components/Topbar.tsx
src/components/Sidebar.tsx
src/components/ChartCard.tsx
src/styles/globals.css
```

Use `echarts-for-react` or lazy-load ECharts on client side.

## API replacement map

| Template area | Suggested real endpoint |
|---|---|
| KPI cards | `/api/v1/nexus/risk-dashboard` |
| Stress chart | `/api/v1/nexus/aggregate/stress/history` |
| Signal family mix | `/api/v1/nexus/signals/latest` grouped by family |
| Entity graph | Kiyannet entity relationship API |
| Claim table | Claim verification API |
| OI bar chart | `/api/v1/nexus/options/oi/{symbol}` |
| Alerts | `/api/v1/nexus/aggregate/events/alerts` |

## Deployment

This is static HTML. You can serve it from nginx, S3-compatible storage, or directly open `index.html`.
