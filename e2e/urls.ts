/**
 * Порты и адреса e2e-прогона: отличаются от дев-портов (3000/5173),
 * чтобы не пересекаться с работающими dev-демонами.
 */
export const API_PORT = 3999;
export const API_BASE_URL = `http://127.0.0.1:${API_PORT}`;

export const UI_PORT = 4170;
export const UI_BASE_URL = `http://127.0.0.1:${UI_PORT}`;
