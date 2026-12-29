// Estrutura oficial de setores e subsetores da Equipe Leviatã (UEA - EST),
// alinhada a Telemetria_2027/site-equipe/src/data/leviataData.js.

export const SETORES_OFICIAIS = [
  {
    id: 'mecanica-naval',
    nome: 'Mecânica Naval',
    subsetores: ['Estruturas', 'Propulsão', 'Ergonomia']
  },
  {
    id: 'eletrica',
    nome: 'Elétrica Embarcada',
    subsetores: ['Telemetria', 'Acionamentos', 'Potência']
  },
  {
    id: 'gestao',
    nome: 'Gestão Estratégica',
    subsetores: ['Financeiro', 'Gestão de Projetos', 'Gestão de Pessoas']
  },
  {
    id: 'marketing',
    nome: 'Marketing',
    subsetores: ['Design e Identidade Visual', 'Produção Audiovisual']
  }
];

export function getSetorById(setorId) {
  return SETORES_OFICIAIS.find((s) => s.id === setorId) || null;
}

export const DIAS_SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];
export const TURNOS_SEMANA = [
  { id: 'manha', label: 'Manhã (08–12h)' },
  { id: 'tarde', label: 'Tarde (14–18h)' },
  { id: 'noite', label: 'Noite (18–21h)' }
];

