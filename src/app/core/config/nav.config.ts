export interface NavItem {
  path: string;
  label: string;
  shortLabel: string;
  icon: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Intelligence',
    items: [
      { path: '/dashboard', label: 'Overview', shortLabel: 'Home', icon: 'fa-solid fa-house' },
      { path: '/kiyannet', label: 'Kiyannet Events', shortLabel: 'Kiyannet', icon: 'fa-solid fa-sitemap' },
      { path: '/nexus', label: 'Nexus Anomalies', shortLabel: 'Nexus', icon: 'fa-solid fa-bolt' },
      { path: '/entity-graph', label: 'Entity Graph', shortLabel: 'Graph', icon: 'fa-solid fa-network-wired' },
      { path: '/risk', label: 'Risk System', shortLabel: 'Risk', icon: 'fa-solid fa-shield-halved' },
      { path: '/options', label: 'Options Positioning', shortLabel: 'Options', icon: 'fa-solid fa-chart-column' },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { path: '/alerts', label: 'Alerts', shortLabel: 'Alerts', icon: 'fa-solid fa-bell' },
      { path: '/stocks', label: 'Stock Intelligence', shortLabel: 'Stocks', icon: 'fa-solid fa-building-columns' },
      { path: '/screener', label: 'Screener', shortLabel: 'Scans', icon: 'fa-solid fa-filter' },
      { path: '/backtest', label: 'Backtest', shortLabel: 'Tests', icon: 'fa-solid fa-vial' },
      { path: '/analytics', label: 'Analytics', shortLabel: 'Stats', icon: 'fa-solid fa-chart-pie' },
      { path: '/papertrade', label: 'Paper Trade', shortLabel: 'Paper', icon: 'fa-solid fa-file-lines' },
      { path: '/profile', label: 'Profile', shortLabel: 'Profile', icon: 'fa-solid fa-user' },
    ],
  },
];
