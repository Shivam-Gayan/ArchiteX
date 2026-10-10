import * as Icons from 'lucide-react';

export const iconMap = {
  'monitor': Icons.Monitor,
  'gateway': Icons.Network,
  'balance': Icons.GitFork,
  'server': Icons.Server,
  'cpu': Icons.Cpu,
  'database': Icons.Database,
  'zap': Icons.Zap,
  'list': Icons.List,
  'share-2': Icons.Share2,
  'activity': Icons.Activity,
  'search': Icons.Search,
  'archive': Icons.Archive,
  'globe': Icons.Globe,
  'shield': Icons.Shield,
  'sliders': Icons.Sliders,
  'alert-triangle': Icons.AlertTriangle,
  'grid': Icons.Grid,
  'bar-chart-2': Icons.BarChart2,
  'file-text': Icons.FileText,
  'git-merge': Icons.GitMerge,
};

/**
 * Returns a Lucide icon component corresponding to the backend icon identifier.
 * Falls back to HelpCircle if not recognized.
 */
export const getIconComponent = (iconName) => {
  if (!iconName) return Icons.Box;
  return iconMap[iconName.toLowerCase()] || Icons.Box;
};
