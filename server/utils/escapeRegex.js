// Escapes user input so it can be safely used inside a RegExp
const escapeRegex = (text = '') => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export default escapeRegex;
