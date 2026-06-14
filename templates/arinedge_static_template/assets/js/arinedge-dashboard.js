const AE = {
  navy: '#031326', blue: '#006DFF', signalBlue: '#009DFF', green: '#0F9F6E', orange: '#F59E0B', red: '#DC2626', grid: '#E2E8F0', muted: '#64748B'
};

function initChart(id, option) {
  const el = document.getElementById(id);
  if (!el || !window.echarts) return;
  const chart = echarts.init(el, null, { renderer: 'canvas' });
  chart.setOption(option);
  window.addEventListener('resize', () => chart.resize());
}

document.getElementById('sidebarToggle')?.addEventListener('click', () => {
  document.getElementById('sidebar')?.classList.toggle('open');
});

document.querySelectorAll('.ae-nav a').forEach(link => {
  link.addEventListener('click', () => {
    document.querySelectorAll('.ae-nav a').forEach(a => a.classList.remove('active'));
    link.classList.add('active');
    document.getElementById('sidebar')?.classList.remove('open');
  });
});

initChart('stressChart', {
  color: [AE.blue, AE.orange],
  tooltip: { trigger: 'axis' },
  legend: { top: 4, right: 0, textStyle: { color: AE.muted } },
  grid: { left: 42, right: 20, top: 48, bottom: 34 },
  xAxis: { type: 'category', boundaryGap: false, data: ['09:15','10:00','11:00','12:00','13:00','14:00','15:00'], axisLine: { lineStyle: { color: AE.grid } }, axisLabel: { color: AE.muted } },
  yAxis: { type: 'value', min: 0, max: 100, splitLine: { lineStyle: { color: '#EEF2F7' } }, axisLabel: { color: AE.muted } },
  series: [
    { name: 'Stress score', type: 'line', smooth: true, symbolSize: 7, data: [34, 39, 48, 54, 62, 66, 62], lineStyle: { width: 3 } },
    { name: 'Volatility pressure', type: 'line', smooth: true, symbolSize: 7, data: [28, 35, 37, 52, 57, 61, 59], lineStyle: { width: 3 } }
  ]
});

initChart('signalPieChart', {
  color: [AE.blue, AE.signalBlue, AE.green, AE.orange, AE.red, '#8B5CF6'],
  tooltip: { trigger: 'item' },
  legend: { bottom: 0, textStyle: { color: AE.muted } },
  series: [{ type: 'pie', radius: ['45%', '70%'], center: ['50%', '43%'], avoidLabelOverlap: true, label: { formatter: '{b}' }, data: [
    { value: 26, name: 'Options' }, { value: 18, name: 'News' }, { value: 14, name: 'Risk' }, { value: 10, name: 'Flow' }, { value: 8, name: 'Volatility' }, { value: 6, name: 'Data quality' }
  ]}]
});

initChart('entityGraph', {
  color: [AE.blue, AE.green, AE.orange, '#8B5CF6'],
  tooltip: {},
  series: [{ type: 'graph', layout: 'force', roam: true, symbolSize: 58, edgeSymbol: ['none','arrow'], edgeSymbolSize: 8,
    label: { show: true, fontSize: 12 }, force: { repulsion: 220, edgeLength: 140 },
    data: [
      { name: 'Ceigall India', category: 0 }, { name: 'PSPCL', category: 1 }, { name: 'Punjab', category: 2 }, { name: 'Battery Storage', category: 3 }, { name: 'Infrastructure', category: 3 }, { name: 'Order Win', category: 1 }
    ],
    links: [
      { source: 'Ceigall India', target: 'PSPCL' }, { source: 'PSPCL', target: 'Punjab' }, { source: 'Punjab', target: 'Battery Storage' }, { source: 'Battery Storage', target: 'Infrastructure' }, { source: 'Ceigall India', target: 'Order Win' }, { source: 'Order Win', target: 'Infrastructure' }
    ],
    lineStyle: { color: '#94A3B8', width: 1.5, curveness: 0.08 }
  }]
});

initChart('riskRadar', {
  color: [AE.blue],
  tooltip: {},
  radar: { indicator: [
    { name: 'Volatility', max: 100 }, { name: 'Liquidity', max: 100 }, { name: 'Event', max: 100 }, { name: 'Correlation', max: 100 }, { name: 'Gap', max: 100 }, { name: 'Options', max: 100 }
  ], axisName: { color: AE.muted }, splitLine: { lineStyle: { color: '#E2E8F0' } }, splitArea: { areaStyle: { color: ['#FFFFFF', '#F8FAFC'] } }, axisLine: { lineStyle: { color: '#CBD5E1' } } },
  series: [{ type: 'radar', areaStyle: { opacity: 0.08 }, data: [{ value: [72, 44, 66, 58, 52, 79], name: 'Current risk' }] }]
});

initChart('oiBarChart', {
  color: [AE.blue, AE.orange],
  tooltip: { trigger: 'axis' },
  legend: { top: 0, textStyle: { color: AE.muted } },
  grid: { left: 48, right: 20, top: 46, bottom: 34 },
  xAxis: { type: 'category', data: ['21600','21700','21800','21900','22000','22100','22200'], axisLabel: { color: AE.muted }, axisLine: { lineStyle: { color: AE.grid } } },
  yAxis: { type: 'value', axisLabel: { color: AE.muted }, splitLine: { lineStyle: { color: '#EEF2F7' } } },
  series: [
    { name: 'Call OI', type: 'bar', data: [42, 64, 88, 116, 134, 92, 58], barGap: '15%' },
    { name: 'Put OI', type: 'bar', data: [118, 102, 86, 74, 52, 36, 24] }
  ]
});
