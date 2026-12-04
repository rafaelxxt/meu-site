// Liga todos os botões [data-wa] ao WhatsApp com a mensagem de cada serviço (src/config.js).
// Sem número configurado, nenhum link quebra: os botões levam ao formulário de contato e o site mostra o marcador.
import { config, pendente, linkWhatsApp } from '../config.js';

export function iniciarWhatsApp() {
  const abrir = (el, href) => {
    el.href = href;
    el.target = '_blank';
    el.rel = 'noopener';
  };

  document.querySelectorAll('[data-wa]').forEach((el) => {
    const href = linkWhatsApp(el.dataset.wa || '');
    if (href) abrir(el, href);
    else {
      // sem número: o botão vira um atalho para o formulário (nunca um href vazio)
      el.setAttribute('href', '#contato');
      el.removeAttribute('target');
      el.removeAttribute('rel');
      el.dataset.pendente = '';
    }
  });

  // canais diretos: viram link quando configurados; senão seguem com o marcador [preencher]
  document.querySelectorAll('[data-canal]').forEach((el) => {
    const chave = el.dataset.canal;
    const valor = config[chave];
    if (pendente(valor)) return;
    el.classList.remove('is-pendente');
    if (chave === 'email') {
      el.href = `mailto:${valor}`;
      el.textContent = valor;
    } else if (chave === 'instagram') {
      el.href = valor.startsWith('http') ? valor : `https://instagram.com/${valor.replace(/^@/, '')}`;
      el.textContent = valor.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, '');
    }
  });

  // o aviso de configuração só aparece quando alguém tenta enviar (contato.js), nunca na página aberta
  const flutuante = document.querySelector('.wa-flutuante');
  if (flutuante) {
    const href = linkWhatsApp(flutuante.dataset.wa || '');
    if (href) {
      abrir(flutuante, href);
      flutuante.hidden = false;
    } else {
      flutuante.hidden = true;
    }
  }
}
