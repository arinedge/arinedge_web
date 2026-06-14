# Page Structure

## Recommended sections

1. Overview
2. Kiyannet Event Intelligence
3. Nexus Anomaly Intelligence
4. Entity Intelligence Graph
5. Risk Intelligence System
6. Options Positioning Intelligence
7. Claim Verification Engine
8. Alerting System
9. Stock Intelligence Pages
10. Template docs

## Component inventory

- Sticky top navbar
- Fixed sidebar navigation
- KPI cards
- Chart cards
- ECharts line chart
- ECharts pie chart
- ECharts graph chart
- ECharts radar chart
- ECharts bar chart
- Tables with severity badges
- Event chain timeline
- Feature cards
- Pill grids
- Alert cards

## How to adapt for real data

Replace dummy values inside:

```text
assets/js/arinedge-dashboard.js
```

For example, `stressChart` can connect to a real endpoint like:

```text
GET /api/v1/nexus/aggregate/stress/history
```

The signal table can connect to:

```text
GET /api/v1/nexus/signals/latest
```

The entity graph can connect to Kiyannet/entity graph endpoints later.
