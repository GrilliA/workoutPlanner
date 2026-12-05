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

/** Kg compatti: 950 → "950", 12 400 → "12.4k". Usato anche da Home. */
export const formatKgValue = (kg: number): string => {
  if (kg <= 0) {
    return "0";
  }

  if (kg >= 1000) {
    return `${(kg / 1000).toFixed(1)}k`;
  }

  return String(Math.round(kg));
};
