// Configuração central do contato. Tudo o que é dado da marca fica aqui — e só aqui.
// Deixe os campos vazios até ter o dado real: o site esconde ou marca o que falta, sem link quebrado.
// whatsapp: só números, com DDI e DDD (ex.: '5511999999999'). Sem espaços, parênteses ou traços.
export const config = {
  marca: 'RS DIGITAL',
  responsavel: 'Rafael Santos',
  whatsapp: '5511994323042',
  email: 'sanyosrafael2@gmail.com',
  instagram: 'https://www.instagram.com/rafael_xxts/',
  dominio: 'https://rafaelxxt.github.io/meu-site',
};

/** verdadeiro quando o dado ainda não foi preenchido (vazio ou marcador [preencher]) */
export const pendente = (v) => !v || !String(v).trim() || String(v).includes('[');

/** link do WhatsApp com a mensagem já escrita; null quando o número não está configurado */
export function linkWhatsApp(mensagem = '') {
  if (pendente(config.whatsapp)) return null;
  const numero = String(config.whatsapp).replace(/\D/g, '');
  if (numero.length < 10) return null;
  return `https://wa.me/${numero}${mensagem ? `?text=${encodeURIComponent(mensagem)}` : ''}`;
}
