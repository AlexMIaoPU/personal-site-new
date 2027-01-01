// All the personal text on the page lives here. Everything below is placeholder.

export const profile = {
  name: 'Alex Miao',
  role: 'Software & Electrical Engineer',
  location: 'Sydney, Australia',
  bio: "Software and Electrical engineer based in Sydney. I have experience in distributed data integration system mainly in the Domain \
  of Power Distribution Networks. Previosuly I've worked on web platforms in Rust and computer vision in Python, and I'm now building a tool \
  for power system analysis. I also love history, hence the guessing game on this page.",
  links: [
    { label: 'Email', href: 'mailto:aleeeexmiao@gmail.com' },
    { label: 'GitHub', href: 'https://github.com/AlexMIaoPU/' },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/alex-y-miao/' },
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
    title: 'Chaos',
    description: 'Recruitment platform built with an async Rust backend with Postgres.',
    tags: ['Tool', 'Rust', 'Postgres', 'sqlx'],
    href: 'https://github.com/devsoc-unsw/chaos/',
  },
  {
    title: 'UNSW Remote labs',
    description: 'A computer vision application built with self-trained CNN model with the Detectron2 library on PyTorch. It extracts electrical connections\
    from images of a circuit board, automating the process of translating electrical design to digitised circuit implementation.',
    tags: ['Tool', 'Deep Learning', 'Computer Vision', 'Python', 'PyTorch'],
    href: 'https://github.com/AlexMIaoPU/remote-lab/',
  },
  {
    title: 'Power Flow Analysis Tool - WIP',
    description: 'Humm I want to make a power flow analysis tool based off techniques I learnt from Steven Low\'s book ..',
    tags: ['Power System Analysis', 'Python'],
  },
];
