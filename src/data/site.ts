// All the personal text on the page lives here. Everything below is placeholder.

export const profile = {
  name: 'Your Name',
  role: 'What you do',
  location: 'Your City',
  bio: 'A sentence or two about who you are, what you work on and what you enjoy.',
  links: [
    { label: 'Email', href: 'mailto:you@example.com' },
    { label: 'GitHub', href: 'https://github.com/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
  ],
};

export interface Project {
  title: string;
  description: string;
  tags: string[];
  href?: string;
}

export const projects: Project[] = [
  {
    title: 'Project one',
    description: 'What it does and why you made it, in a sentence or two.',
    tags: ['Tool', 'Language'],
    href: 'https://example.com/',
  },
  {
    title: 'Project two',
    description: 'What it does and why you made it, in a sentence or two.',
    tags: ['Tool', 'Language'],
    href: 'https://example.com/',
  },
  {
    title: 'Project three',
    description: 'A project without a link works too.',
    tags: ['Tool'],
  },
];
