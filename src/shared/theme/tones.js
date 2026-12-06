import palette from './palette.json' with { type: 'json' };

// Semantic color pairs. Only palette tokens, so badges and chips stay on-brand.
export const tones = {
  success: { background: palette.mist, text: palette.flag },
  warning: { background: palette.sand, text: palette.olive },
  danger: { background: palette.rose, text: palette.red },
  info: { background: palette.mist, text: palette.forest },
  neutral: { background: palette.sand, text: palette.muted },
  admin: { background: palette.mist, text: palette.forest },
  client: { background: palette.sand, text: palette.olive },
  staff: { background: palette.white, text: palette.green, border: palette.green },
};

export const roleTones = {
  Administrador: 'admin',
  Trabajador: 'staff',
  Cliente: 'client',
};

export const orderStatusTones = {
  submitted: 'warning',
  preparing: 'info',
  ready: 'success',
  delivered: 'neutral',
  cancelled: 'danger',
};
