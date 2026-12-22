/**
 * Utilidades compartidas de validación y cliente de los nuevos analizadores.
 *
 * Las validaciones del navegador son una ayuda de usabilidad; el backend
 * repite y endurece todas las comprobaciones. Las peticiones se envían al
 * backend propio: ninguna URL se abre, ninguna imagen se procesa fuera del
 * servidor y no se almacena contenido en el cliente.
 */

export const MAX_EMAIL_BODY_LENGTH = 8000;
export const MAX_EMAIL_SUBJECT_LENGTH = 500;
export const MAX_EMAIL_SENDER_NAME_LENGTH = 200;
export const MAX_EMAIL_SENDER_ADDRESS_LENGTH = 254;
export const MAX_EMAIL_LINKS_LENGTH = 2000;
export const MAX_URL_LENGTH = 2048;
export const MAX_IMAGE_BYTES = 2_000_000;
export const ALLOWED_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const RISK_LEVELS = new Set(['low', 'caution', 'high', 'critical']);
const EMAIL_ADDRESS_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_CONTROL_PATTERN = /[\u0000-\u001f\u007f\u200b-\u200f\ufeff]/;

export const CONNECTION_ERROR_MESSAGE =
  'No se ha podido conectar con el servicio de análisis. Comprueba tu conexión e inténtalo de nuevo.';
export const INVALID_RESULT_MESSAGE =
  'El servicio de análisis no devolvió un resultado válido. Inténtalo de nuevo más tarde.';

const DEFAULT_ERROR_MESSAGES = {
  413: 'La petición es demasiado grande. Reduce el tamaño del contenido e inténtalo de nuevo.',
  415: 'El formato del archivo no es compatible. Inténtalo con otro formato permitido.',
  422: 'La información enviada no es válida. Revísala e inténtalo de nuevo.',
  429: 'Se han realizado demasiadas solicitudes en poco tiempo. Espera un momento e inténtalo de nuevo.',
  502: 'El servicio de análisis no devolvió una respuesta válida. Inténtalo de nuevo más tarde.',
  503: 'El servicio de análisis no está disponible en este momento. Inténtalo de nuevo más tarde.',
  504: 'El análisis está tardando demasiado. Inténtalo de nuevo en unos minutos.',
};

export function getErrorMessage(status, overrides = {}) {
  return (
    overrides[status] ||
    DEFAULT_ERROR_MESSAGES[status] ||
    'No se ha podido completar el análisis. Inténtalo de nuevo más tarde.'
  );
}

export function isAnalysisResult(value) {
  return Boolean(
    value &&
      typeof value === 'object' &&
      typeof value.summary === 'string' &&
      RISK_LEVELS.has(value.risk_level),
  );
}

export function validateEmailForm(values = {}) {
  const senderName = typeof values.senderName === 'string' ? values.senderName.trim() : '';
  const senderAddress =
    typeof values.senderAddress === 'string' ? values.senderAddress.trim() : '';
  const subject = typeof values.subject === 'string' ? values.subject.trim() : '';
  const body = typeof values.body === 'string' ? values.body : '';
  const links = typeof values.links === 'string' ? values.links.trim() : '';

  if (!body.trim()) {
    return 'Escribe o pega el cuerpo del correo.';
  }
  if (body.trim().length > MAX_EMAIL_BODY_LENGTH) {
    return `El cuerpo del correo no puede superar los ${MAX_EMAIL_BODY_LENGTH} caracteres.`;
  }
  if (senderName.length > MAX_EMAIL_SENDER_NAME_LENGTH) {
    return `El nombre del remitente no puede superar los ${MAX_EMAIL_SENDER_NAME_LENGTH} caracteres.`;
  }
  if (senderAddress) {
    if (senderAddress.length > MAX_EMAIL_SENDER_ADDRESS_LENGTH) {
      return `La dirección del remitente no puede superar los ${MAX_EMAIL_SENDER_ADDRESS_LENGTH} caracteres.`;
    }
    const parts = senderAddress.split('@');
    const localPart = parts[0] || '';
    if (
      parts.length !== 2 ||
      !EMAIL_ADDRESS_PATTERN.test(senderAddress) ||
      localPart.length > 64 ||
      localPart.startsWith('.') ||
      localPart.endsWith('.') ||
      localPart.includes('..')
    ) {
      return 'La dirección del remitente no tiene un formato válido.';
    }
  }
  if (subject.length > MAX_EMAIL_SUBJECT_LENGTH) {
    return `El asunto no puede superar los ${MAX_EMAIL_SUBJECT_LENGTH} caracteres.`;
  }
  if (links.length > MAX_EMAIL_LINKS_LENGTH) {
    return `Los enlaces no pueden superar los ${MAX_EMAIL_LINKS_LENGTH} caracteres.`;
  }
  return null;
}

export function validateUrlInput(value) {
  if (typeof value !== 'string') {
    return 'Escribe o pega una dirección web.';
  }
  const cleaned = value.trim();
  if (!cleaned) {
    return 'Escribe o pega una dirección web.';
  }
  if (cleaned.length > MAX_URL_LENGTH) {
    return `La URL no puede superar los ${MAX_URL_LENGTH} caracteres.`;
  }
  if (/\s/.test(cleaned)) {
    return 'La URL no puede contener espacios.';
  }
  if (cleaned.includes('\\')) {
    return 'La URL no puede contener barras invertidas.';
  }
  if (URL_CONTROL_PATTERN.test(cleaned)) {
    return 'La URL contiene caracteres no permitidos.';
  }

  let parsed;
  try {
    parsed = new URL(cleaned);
  } catch {
    return 'La URL no tiene un formato válido. Debe empezar por http:// o https://.';
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return 'La URL debe empezar por http:// o https://.';
  }
  if (!parsed.hostname) {
    return 'La URL no contiene un dominio válido.';
  }
  return null;
}

export function validateImageFile(file) {
  if (!file) {
    return 'Selecciona una imagen para analizar.';
  }
  if (typeof file.size !== 'number' || file.size <= 0) {
    return 'La imagen está vacía o no es válida.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'La imagen no puede superar los 2 MB. Reduce su tamaño e inténtalo de nuevo.';
  }
  const type = typeof file.type === 'string' ? file.type.toLowerCase() : '';
  const name = typeof file.name === 'string' ? file.name : '';
  if (type) {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(type)) {
      return 'Formato no compatible. Usa una imagen PNG, JPEG o WebP.';
    }
  } else if (!/\.(png|jpe?g|webp)$/i.test(name)) {
    return 'Formato no compatible. Usa una imagen PNG, JPEG o WebP.';
  }
  return null;
}

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function interpretResponse(response, payload, errorOverrides) {
  if (!response.ok) {
    return { error: getErrorMessage(response.status, errorOverrides) };
  }
  if (!isAnalysisResult(payload)) {
    return { error: INVALID_RESULT_MESSAGE };
  }
  return { result: payload };
}

export async function postJsonAnalysis(endpoint, payload, options = {}) {
  const { fetchImpl = fetch, errorOverrides = {} } = options;
  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    return { error: CONNECTION_ERROR_MESSAGE };
  }
  const body = await parseJsonSafe(response);
  return interpretResponse(response, body, errorOverrides);
}

export function analyzeEmail(payload, options = {}) {
  return postJsonAnalysis('/api/analyze/email', payload, options);
}

export function analyzeUrl(url, options = {}) {
  return postJsonAnalysis('/api/analyze/url', { url }, options);
}

export async function analyzeImage(file, options = {}) {
  const { fetchImpl = fetch, errorOverrides = {} } = options;
  const formData = new FormData();
  formData.append('image', file);
  let response;
  try {
    response = await fetchImpl('/api/analyze/image', {
      method: 'POST',
      body: formData,
    });
  } catch {
    return { error: CONNECTION_ERROR_MESSAGE };
  }
  const body = await parseJsonSafe(response);
  return interpretResponse(response, body, errorOverrides);
}
