/** How a wrong guess is described, by how many years out it is at most. */
export const HEAT = [
  { within: 2, color: '#ff7a5c', label: 'Boiling hot', detail: 'is almost exactly right.' },
  { within: 10, color: '#ff9f63', label: 'Very hot', detail: 'is only a few years out.' },
  { within: 30, color: '#f5c583', label: 'Hot', detail: 'is getting close.' },
  { within: 100, color: '#b9d3e2', label: 'Cold', detail: 'is some way off.' },
  { within: 300, color: '#8cc4f0', label: 'Very cold', detail: 'is a long way off.' },
  { within: Infinity, color: '#76a9ff', label: 'Freezing cold', detail: 'is hundreds of years off.' },
];
