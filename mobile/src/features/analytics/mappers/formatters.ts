export const formatSignedPercent = (value: number | null): string => {
  if (value === null) {
    return "Dati insufficienti";
  }

  const rounded = value.toLocaleString("it-IT", { maximumFractionDigits: 1 });
  if (value > 0) {
    return `+${rounded}% vs periodo precedente`;
  }

  if (value < 0) {
    return `${rounded}% vs periodo precedente`;
  }

  return "In linea con il periodo precedente";
};
