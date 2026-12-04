const oldPortfolioSections = [
  '#topo', '#sobre', '#trajetoria', '#projetos', '#estudio-de-posts',
  '#tcc', '#stack-tech', '#contato',
];

if (location.pathname === '/' && oldPortfolioSections.includes(location.hash)) {
  location.replace('/portifolio/' + location.search + location.hash);
}
