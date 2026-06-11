// Execute com: node gerar-artigos.js
// Gera os 9 arquivos HTML individuais do blog

const fs = require('fs');
const path = require('path');

const SVG_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <symbol id="ic-apple" viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></symbol>
  <symbol id="ic-phone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18.01"/></symbol>
  <symbol id="ic-mac" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M1 20h22"/></symbol>
  <symbol id="ic-battery" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="6" width="18" height="12" rx="2"/><line x1="23" y1="13" x2="23" y2="11"/><line x1="6" y1="10" x2="6" y2="14"/><line x1="10" y1="10" x2="10" y2="14"/></symbol>
  <symbol id="ic-drop" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></symbol>
  <symbol id="ic-shield" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></symbol>
  <symbol id="ic-cloud" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></symbol>
  <symbol id="ic-watch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><polyline points="12 9 12 12 13.5 13.5"/><path d="M16.51 17.35l-.35 3.37a2 2 0 0 1-2 1.78H9.83a2 2 0 0 1-2-1.78l-.35-3.37m.01-10.7.35-3.37A2 2 0 0 1 9.83 1.5h4.35a2 2 0 0 1 2 1.78l.35 3.37"/></symbol>
  <symbol id="ic-wrench" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></symbol>
  <symbol id="ic-cart" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></symbol>
  <symbol id="ic-wpp" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></symbol>
  <symbol id="ic-ig" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></symbol>
  <symbol id="ic-tt" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.95a8.27 8.27 0 0 0 4.83 1.54V7.04a4.85 4.85 0 0 1-1.06-.35z"/></symbol>
  <symbol id="ic-link" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></symbol>
  <symbol id="ic-back" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></symbol>
  <symbol id="ic-clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></symbol>
  <symbol id="ic-calendar" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></symbol>
  <symbol id="ic-user" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></symbol>
  <symbol id="ic-info" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></symbol>
  <symbol id="ic-alert" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></symbol>
</defs></svg>`;

const HEADER = `<header class="header">
  <div class="header-inner">
    <a href="/blog/index.html" class="logo">
      <img src="/images/logowethree.svg" alt="We Three - We Fix">
      <span class="logo-blog">Blog</span>
    </a>
    <nav class="header-nav">
      <a href="/blog/index.html" class="nav-link"><svg width="14" height="14"><use href="#ic-back"/></svg> Blog</a>
      <a href="https://wa.me/5598991608500?text=Oi, vi o blog da We Fix e quero um orçamento" class="nav-link wr" target="_blank"><svg width="14" height="14"><use href="#ic-wpp"/></svg> Orçamento</a>
    </nav>
  </div>
</header>`;

const FOOTER = `<footer class="footer">
  <img src="/images/logowethree.svg" alt="We Three">
  <p>We Fix · Assistência Técnica Autorizada Apple IRP</p>
  <p style="margin-top:4px;font-size:12px">Peças originais · Técnicos certificados · Garantia Apple</p>
  <div class="footer-links">
    <a href="/blog/index.html">Blog</a>
    <a href="/iphones-novos.html">iPhones Novos</a>
    <a href="/iphones-seminovos.html">Seminovos</a>
    <a href="https://instagram.com/wefix" target="_blank"><svg width="12" height="12"><use href="#ic-ig"/></svg> Instagram</a>
    <a href="https://tiktok.com/@wefix" target="_blank"><svg width="12" height="12"><use href="#ic-tt"/></svg> TikTok</a>
    <a href="https://wa.me/5598991608500" target="_blank"><svg width="12" height="12"><use href="#ic-wpp"/></svg> WhatsApp</a>
  </div>
  <p style="margin-top:20px;font-size:11px;color:var(--text3)">© 2026 We Fix. Todos os direitos reservados.</p>
</footer>`;

const SHARE_JS = `<script>
function shareWpp(){window.open('https://wa.me/?text='+encodeURIComponent(document.title+'\\n'+location.href),'_blank')}
function shareLink(){if(navigator.share){navigator.share({title:document.title,url:location.href})}else{navigator.clipboard.writeText(location.href);alert('Link copiado!')}}
</script>`;

const RELATED_DATA = {
  'we-fix-assistencia-autorizada-apple-irp': {title:'We Fix: Assistência Autorizada Apple IRP', icon:'shield'},
  'iphone-tela-quebrada':      {title:'iPhone com tela quebrada? Veja o que fazer', icon:'phone'},
  'bateria-iphone-quando-trocar': {title:'Bateria do iPhone: quando é hora de trocar', icon:'battery'},
  'iphone-molhado-o-que-fazer':   {title:'iPhone caiu na água: aja nos primeiros 30min', icon:'drop'},
  'garantia-apple-irp-diferenca': {title:'Autorizada vs. não autorizada: diferença real', icon:'shield'},
  'como-fazer-backup-iphone':     {title:'Como fazer backup do iPhone', icon:'cloud'},
  'iphone-lento-solucoes':        {title:'iPhone lento? 7 soluções que funcionam', icon:'phone'},
  'macbook-conserto-vale-pena':   {title:'Consertar o MacBook ou é melhor trocar?', icon:'mac'},
  'apple-watch-manutencao':       {title:'Apple Watch: tela e bateria — como resolver', icon:'watch'},
};

const IC_INFO  = `<svg class="tip-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
const IC_ALERT = `<svg class="warning-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
const IC_TOOL  = `<svg style="width:14px;height:14px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`;

const COVER_ICONS = {
  apple:   `<svg width="100" height="100" viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>`,
  phone:   `<svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18.01"/></svg>`,
  battery: `<svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="6" width="18" height="12" rx="2"/><line x1="23" y1="13" x2="23" y2="11"/><line x1="6" y1="10" x2="6" y2="14"/><line x1="10" y1="10" x2="10" y2="14"/></svg>`,
  drop:    `<svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
  shield:  `<svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  cloud:   `<svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>`,
  mac:     `<svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M1 20h22"/></svg>`,
  watch:   `<svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><polyline points="12 9 12 12 13.5 13.5"/><path d="M16.51 17.35l-.35 3.37a2 2 0 0 1-2 1.78H9.83a2 2 0 0 1-2-1.78l-.35-3.37m.01-10.7.35-3.37A2 2 0 0 1 9.83 1.5h4.35a2 2 0 0 1 2 1.78l.35 3.37"/></svg>`,
};

const RELATED_ICONS = {
  phone:   `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18.01"/></svg>`,
  battery: `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="6" width="18" height="12" rx="2"/><line x1="23" y1="13" x2="23" y2="11"/></svg>`,
  drop:    `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
  shield:  `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  cloud:   `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>`,
  mac:     `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M1 20h22"/></svg>`,
  watch:   `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><polyline points="12 9 12 12 13.5 13.5"/></svg>`,
  apple:   `<svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>`,
};

const ARTICLES = [
  {
    slug: 'we-fix-assistencia-autorizada-apple-irp',
    title: 'We Fix agora é Assistência Técnica Autorizada Apple IRP — o que isso significa para você',
    subtitle: 'Entenda o programa IRP da Apple, por que peças originais importam e por que a We Fix é a melhor escolha para o seu dispositivo.',
    cat: 'We Fix', catIcon: 'shield', coverIcon: 'apple',
    date: '1 Jun 2026', readTime: '5 min',
    keywords: 'We Fix, IRP Apple, assistência autorizada Apple, peças originais iPhone, assistência técnica Apple',
    tags: ['IRP Apple','Assistência Autorizada','iPhone','We Fix','peças originais'],
    related: ['iphone-tela-quebrada','bateria-iphone-quando-trocar','garantia-apple-irp-diferenca'],
    content: `
      <h2>O que é o programa IRP da Apple?</h2>
      <p>O <strong>Independent Repair Provider (IRP)</strong> é um programa oficial da Apple que permite que assistências técnicas independentes realizem reparos com <em>peças 100% originais Apple</em>, ferramentas certificadas e treinamento direto da Apple.</p>
      <div class="tip">${IC_INFO}<div class="tip-text"><strong>Resumindo:</strong> ao levar seu iPhone para uma assistência IRP como a We Fix, você tem a mesma qualidade de reparo da Apple Store — com atendimento personalizado e sem fila.</div></div>
      <h2>Por que isso importa para você?</h2>
      <p>Muita gente ainda leva o iPhone para assistências não autorizadas e acaba recebendo <strong>peças de segunda linha</strong> que comprometem a câmera, a bateria e até a segurança do aparelho.</p>
      <ul>
        <li><strong>Peças originais Apple</strong> — mesma qualidade da Apple Store</li>
        <li><strong>Técnicos certificados</strong> — treinamento oficial Apple</li>
        <li><strong>Garantia Apple</strong> — reparo coberto pela garantia de fábrica</li>
        <li><strong>Software calibrado</strong> — iOS reconhece a peça como original</li>
        <li><strong>Dados seguros</strong> — não pedimos sua senha, respeitamos sua privacidade</li>
      </ul>
      <h2>O problema das assistências não autorizadas</h2>
      <div class="highlight-box">
        <h4>${IC_TOOL} Riscos de assistências não autorizadas</h4>
        <ul>
          <li>Peças paralelas que degradam rapidamente</li>
          <li>Tela com cores erradas ou touch não responsivo</li>
          <li>Bateria sem certificação que pode <strong>inflar ou superaquecer</strong></li>
          <li>Perda da garantia Apple no aparelho inteiro</li>
          <li>iPhone bloqueado pelo iOS após detecção de peça não original</li>
        </ul>
      </div>
      <h2>We Fix: onde a qualidade Apple encontra o atendimento humano</h2>
      <p>A <strong>We Fix</strong> é especializada em reparos com peças 100% originais. Atendemos iPhone, iPad, MacBook e Apple Watch.</p>
      <ul>
        <li>Troca de tela (iPhone e iPad)</li>
        <li>Troca de bateria com calibração oficial</li>
        <li>Recuperação de iPhone molhado</li>
        <li>Reparo de placa e componentes</li>
        <li>MacBook e Apple Watch</li>
      </ul>
      <blockquote>"Nossa missão é simples: devolver seu dispositivo Apple funcionando como novo, com peças originais e garantia que você pode confiar."</blockquote>
      <h2>Como agendar seu reparo na We Fix</h2>
      <p>Entre em contato pelo WhatsApp, descreva o problema e receba um orçamento sem compromisso. A maioria dos reparos fica pronta em poucas horas.</p>`
  },
  {
    slug: 'iphone-tela-quebrada',
    title: 'iPhone com tela quebrada? Veja o que fazer antes de ir a qualquer lugar',
    subtitle: 'Antes de levar para qualquer assistência, saiba os riscos e por que ir a uma autorizada faz toda a diferença.',
    cat: 'iPhone', catIcon: 'phone', coverIcon: 'phone',
    date: '28 Mai 2026', readTime: '4 min',
    keywords: 'iPhone tela quebrada, consertar tela iPhone, troca de tela iPhone, assistência iPhone, reparo tela',
    tags: ['tela quebrada','iPhone','reparo','assistência autorizada'],
    related: ['bateria-iphone-quando-trocar','garantia-apple-irp-diferenca','como-fazer-backup-iphone'],
    content: `
      <h2>Primeira coisa: não entre em pânico</h2>
      <p>A tela quebrou, mas o iPhone provavelmente ainda funciona. A maioria das quedas quebra apenas o <strong>vidro externo</strong>, mantendo o display OLED intacto por baixo.</p>
      <div class="tip">${IC_INFO}<div class="tip-text">Se o touch ainda funciona e a imagem está normal, apenas o vidro se quebrou. O reparo é mais simples e barato.</div></div>
      <h2>O que NÃO fazer com iPhone de tela quebrada</h2>
      <div class="highlight-box">
        <h4>${IC_TOOL} Evite esses erros comuns</h4>
        <ul>
          <li><strong>Não use fita adesiva</strong> — fragmentos de vidro podem penetrar mais</li>
          <li><strong>Não mergulhe em água</strong> — a vedação IP foi comprometida com a queda</li>
          <li><strong>Não leve a qualquer assistência</strong> — peças de terceiros desbloqueiam alertas no iOS</li>
          <li><strong>Não ignore</strong> — rachaduras crescem e podem atingir o display</li>
        </ul>
      </div>
      <h2>Quanto custa trocar a tela do iPhone?</h2>
      <p>O preço varia de acordo com o modelo. Na <strong>We Fix</strong>, trabalhamos com peças <em>100% originais Apple</em>:</p>
      <ul>
        <li>iPhone 13 / 13 mini — a partir de R$ 699</li>
        <li>iPhone 14 / 14 Plus — a partir de R$ 799</li>
        <li>iPhone 15 / 15 Plus — a partir de R$ 899</li>
        <li>iPhone 15 Pro / Pro Max — consulte</li>
      </ul>
      <blockquote>Esses valores incluem mão de obra, peça original Apple e garantia de 90 dias no serviço.</blockquote>
      <h2>Por que escolher a We Fix para trocar a tela?</h2>
      <p>Por ser uma <strong>Assistência Autorizada IRP Apple</strong>, utilizamos apenas peças originais calibradas pelo iOS. Isso significa que o Touch ID, Face ID e True Tone continuam funcionando perfeitamente após o reparo — o que não acontece com peças paralelas.</p>
      <h2>Quanto tempo demora?</h2>
      <p>A troca de tela na We Fix geralmente leva entre <strong>1 a 2 horas</strong>. Para modelos mais recentes com Face ID integrado ao vidro, pode levar até meio período.</p>`
  },
  {
    slug: 'bateria-iphone-quando-trocar',
    title: 'Bateria do iPhone: quando é hora de trocar e quanto custa',
    subtitle: 'Seu iPhone descarrega rápido ou desliga sozinho? Saiba quando a bateria precisa ser trocada e quanto você vai pagar na We Fix.',
    cat: 'Bateria', catIcon: 'battery', coverIcon: 'battery',
    date: '25 Mai 2026', readTime: '4 min',
    keywords: 'bateria iPhone, trocar bateria iPhone, saúde bateria iPhone, custo bateria iPhone, iPhone descarregando rápido',
    tags: ['bateria','iPhone','troca de bateria','autonomia','reparo'],
    related: ['iphone-tela-quebrada','iphone-lento-solucoes','we-fix-assistencia-autorizada-apple-irp'],
    content: `
      <h2>Como saber se minha bateria precisa ser trocada?</h2>
      <p>O próprio iPhone tem uma ferramenta para isso. Vá em <strong>Ajustes → Bateria → Saúde da Bateria e Recarga</strong>.</p>
      <div class="highlight-box">
        <h4>${IC_TOOL} Guia de Saúde da Bateria</h4>
        <ul>
          <li><strong>100% – 85%:</strong> Bateria em bom estado</li>
          <li><strong>84% – 80%:</strong> Desempenho começando a cair — considere trocar</li>
          <li><strong>Abaixo de 80%:</strong> Apple recomenda substituição</li>
          <li><strong>"Desempenho reduzido":</strong> Troque imediatamente — iPhone pode desligar sozinho</li>
        </ul>
      </div>
      <h2>Sinais de que a bateria está falhando</h2>
      <ul>
        <li>iPhone desliga sozinho com mais de 20% de carga</li>
        <li>Bateria vai de 50% para 0% rapidamente</li>
        <li>iPhone esquenta muito mesmo sem uso intenso</li>
        <li>Carregamento demora mais que o normal</li>
        <li>Apps fecham sozinhos</li>
      </ul>
      <div class="tip">${IC_INFO}<div class="tip-text">Uma bateria original Apple tem ciclos suficientes para manter 80% da capacidade por pelo menos 500 ciclos completos de carga.</div></div>
      <h2>Quanto custa trocar a bateria do iPhone na We Fix?</h2>
      <ul>
        <li>iPhone 12 series — R$ 299</li>
        <li>iPhone 13 series — R$ 349</li>
        <li>iPhone 14 series — R$ 399</li>
        <li>iPhone 15 series — R$ 449</li>
      </ul>
      <blockquote>Todos os reparos incluem bateria 100% original Apple e garantia de 90 dias. O iOS reconhece a nova bateria e exibe a saúde a partir de 100%.</blockquote>
      <h2>Cuidados para prolongar a vida da bateria</h2>
      <ol>
        <li>Ative a <strong>Recarga Otimizada</strong> em Ajustes → Bateria</li>
        <li>Evite carregar até 100% todos os dias — mantenha entre 20% e 80%</li>
        <li>Use carregadores Apple ou certificados MFi</li>
        <li>Evite exposição a calor excessivo</li>
        <li>Atualize o iOS regularmente</li>
      </ol>`
  },
  {
    slug: 'iphone-molhado-o-que-fazer',
    title: 'iPhone caiu na água: os primeiros 30 minutos são decisivos',
    subtitle: 'Saiba exatamente o que fazer (e o que NÃO fazer) nos primeiros minutos após seu iPhone cair na água.',
    cat: 'Emergência', catIcon: 'drop', coverIcon: 'drop',
    date: '22 Mai 2026', readTime: '4 min',
    keywords: 'iPhone caiu na água, iPhone molhado, o que fazer iPhone molhado, recuperar iPhone molhado, iPhone encharcado',
    tags: ['iPhone molhado','água','emergência','reparo','dica'],
    related: ['iphone-tela-quebrada','garantia-apple-irp-diferenca','we-fix-assistencia-autorizada-apple-irp'],
    content: `
      <h2>Calma — o iPhone é resistente, mas não à prova d'água para sempre</h2>
      <p>iPhones modernos têm certificação IP68, mas isso <strong>não significa à prova d'água permanente</strong>. A vedação desgasta com o tempo e quedas anteriores podem comprometê-la. A ação rápida nos primeiros minutos pode salvar seu iPhone.</p>
      <h2>O que fazer imediatamente (primeiros 5 minutos)</h2>
      <ol>
        <li><strong>Retire da água imediatamente</strong></li>
        <li><strong>Desligue o iPhone</strong> — segure o botão lateral + volume</li>
        <li><strong>Remova capas e acessórios</strong></li>
        <li><strong>Seque a superfície</strong> com pano macio e seco</li>
        <li><strong>Segure com o conector para baixo</strong> e balance levemente para remover água da porta</li>
      </ol>
      <div class="warning">${IC_ALERT}<div class="tip-text"><strong>NÃO faça:</strong> Não coloque no arroz (não funciona e pode entrar partículas). Não use secador de cabelo (danifica componentes). Não carregue antes de secar completamente.</div></div>
      <h2>As próximas horas</h2>
      <p>Coloque o iPhone em posição vertical em ambiente com boa circulação de ar por pelo menos <strong>30 minutos antes de ligar</strong>. Aguarde 5 horas antes de tentar carregar.</p>
      <div class="tip">${IC_INFO}<div class="tip-text">O iOS avisa quando detecta umidade na porta e bloqueia o carregamento. Confie nesse aviso — aguarde até a mensagem desaparecer.</div></div>
      <h2>Quando procurar a We Fix</h2>
      <p>Se o iPhone não ligar, apresentar tela escura, áudio abafado, câmera embaçada ou qualquer comportamento estranho — leve imediatamente para a We Fix. A corrosão interna avança rápido.</p>
      <blockquote>Quanto antes você trouxer, maiores as chances de recuperação completa. Esperar pode significar danos permanentes à placa-mãe.</blockquote>`
  },
  {
    slug: 'garantia-apple-irp-diferenca',
    title: 'Assistência autorizada Apple vs. não autorizada: qual a diferença real?',
    subtitle: 'Peças originais, garantia Apple, técnicos certificados — veja porque isso importa para o seu iPhone.',
    cat: 'Autorizada', catIcon: 'shield', coverIcon: 'shield',
    date: '18 Mai 2026', readTime: '5 min',
    keywords: 'assistência autorizada Apple, diferença assistência Apple, IRP Apple, garantia Apple reparo, peças originais iPhone',
    tags: ['assistência autorizada','IRP Apple','garantia','peças originais','We Fix'],
    related: ['we-fix-assistencia-autorizada-apple-irp','iphone-tela-quebrada','bateria-iphone-quando-trocar'],
    content: `
      <h2>A diferença começa nas peças</h2>
      <p>Uma <strong>peça original Apple</strong> é fabricada com os mesmos materiais e padrões de qualidade do iPhone original. Uma peça de terceiros pode ser visualmente idêntica, mas internamente é completamente diferente.</p>
      <div class="highlight-box">
        <h4>${IC_TOOL} Peças Originais Apple (We Fix IRP)</h4>
        <ul>
          <li>True Tone e Ceramic Shield funcionam perfeitamente</li>
          <li>Touch ID e Face ID sem alertas do iOS</li>
          <li>Bateria com ciclos certificados pela Apple</li>
          <li>Câmera calibrada com software original</li>
          <li>iOS reconhece a peça — sem mensagem de aviso</li>
        </ul>
      </div>
      <div class="warning">${IC_ALERT}<div class="tip-text"><strong>Peças de terceiros:</strong> O iOS 16+ exibe alertas permanentes na Central de Notificações quando detecta peças não originais em telas, baterias e câmeras.</div></div>
      <h2>O que diz a Apple sobre reparos não autorizados?</h2>
      <p>A política oficial da Apple é clara: reparos realizados com peças não originais ou por técnicos não certificados podem <strong>anular a garantia do dispositivo</strong> inteiro, não apenas da peça trocada.</p>
      <h2>Por que assistências não autorizadas cobram mais barato?</h2>
      <p>Porque usam peças de mercado paralelo, sem os testes de qualidade da Apple. O preço menor hoje pode significar um custo muito maior amanhã — quando o display começar a descolorir ou a bateria inflar.</p>
      <h2>O que é o programa IRP e como a We Fix se qualificou?</h2>
      <ol>
        <li>Treinamento técnico certificado pela Apple</li>
        <li>Auditoria das ferramentas e do ambiente de reparo</li>
        <li>Acesso ao sistema de pedidos de peças originais Apple</li>
        <li>Compromisso com os padrões de qualidade Apple</li>
      </ol>
      <blockquote>"Ser IRP não é apenas um selo — é um compromisso diário com a qualidade que seu iPhone merece."</blockquote>`
  },
  {
    slug: 'como-fazer-backup-iphone',
    title: 'Como fazer backup do iPhone antes de levar para manutenção',
    subtitle: 'Passo a passo para garantir que seus dados estejam seguros antes de qualquer reparo.',
    cat: 'Tutorial', catIcon: 'cloud', coverIcon: 'cloud',
    date: '15 Mai 2026', readTime: '3 min',
    keywords: 'backup iPhone, como fazer backup iPhone, iCloud backup, backup iPhone antes reparo, salvar dados iPhone',
    tags: ['backup','iPhone','iCloud','tutorial','manutenção'],
    related: ['iphone-tela-quebrada','bateria-iphone-quando-trocar','iphone-lento-solucoes'],
    content: `
      <h2>Por que fazer backup antes da manutenção?</h2>
      <p>Alguns reparos exigem que o iPhone seja resetado ou atualizado. Mesmo que seja raro, <strong>sempre tenha um backup atualizado</strong> antes de deixar o aparelho para reparo.</p>
      <h2>Opção 1: Backup no iCloud (recomendado)</h2>
      <ol>
        <li>Conecte ao Wi-Fi</li>
        <li>Vá em <strong>Ajustes → [seu nome] → iCloud → Backup do iCloud</strong></li>
        <li>Toque em <strong>"Fazer backup agora"</strong></li>
        <li>Aguarde a conclusão (pode levar alguns minutos)</li>
      </ol>
      <div class="tip">${IC_INFO}<div class="tip-text">O iCloud oferece 5GB grátis. Se não for suficiente, assine o iCloud+ (a partir de R$ 3,90/mês) ou faça backup no computador.</div></div>
      <h2>Opção 2: Backup no Mac ou PC</h2>
      <ol>
        <li>Conecte o iPhone com o cabo Lightning/USB-C</li>
        <li>No Mac: abra o <strong>Finder → clique no iPhone → "Fazer backup agora"</strong></li>
        <li>No PC: abra o <strong>iTunes → ícone do iPhone → "Fazer backup agora"</strong></li>
        <li>Aguarde a conclusão</li>
      </ol>
      <h2>O que o backup salva?</h2>
      <ul>
        <li>Fotos e vídeos (se ativado)</li>
        <li>Contatos, calendários e notas</li>
        <li>Apps e dados dos apps</li>
        <li>Configurações do iPhone</li>
        <li>Mensagens do iMessage</li>
      </ul>
      <blockquote>Na We Fix, nunca acessamos seus dados pessoais. Mas um backup é sempre sua melhor proteção — independente de onde você faça o reparo.</blockquote>`
  },
  {
    slug: 'iphone-lento-solucoes',
    title: 'iPhone lento? 7 soluções que funcionam de verdade',
    subtitle: 'Antes de trocar de aparelho, teste essas dicas para deixar seu iPhone rápido de novo.',
    cat: 'Dica', catIcon: 'phone', coverIcon: 'phone',
    date: '12 Mai 2026', readTime: '4 min',
    keywords: 'iPhone lento, iPhone travando, como deixar iPhone mais rápido, iPhone lento solução, melhorar desempenho iPhone',
    tags: ['iPhone lento','dica','performance','iOS','otimização'],
    related: ['bateria-iphone-quando-trocar','como-fazer-backup-iphone','we-fix-assistencia-autorizada-apple-irp'],
    content: `
      <h2>Por que o iPhone fica lento?</h2>
      <p>As principais causas são: <strong>bateria degradada</strong> (o iOS reduz a velocidade do processador para proteger a bateria), armazenamento cheio, iOS desatualizado ou muitos apps em segundo plano.</p>
      <h2>7 soluções que realmente funcionam</h2>
      <ol>
        <li><strong>Verifique a saúde da bateria</strong><br>Ajustes → Bateria → Saúde da Bateria. Se estiver abaixo de 80%, troque a bateria na We Fix.</li>
        <li><strong>Libere espaço de armazenamento</strong><br>Ajustes → Geral → Armazenamento. Mantenha ao menos 10% livre para o sistema funcionar bem.</li>
        <li><strong>Reinicie o iPhone</strong><br>Limpa a memória RAM e resolve travamentos temporários.</li>
        <li><strong>Atualize o iOS</strong><br>Novas versões trazem otimizações de desempenho para cada modelo.</li>
        <li><strong>Desative a transparência</strong><br>Ajustes → Acessibilidade → Exibição e Tamanho do Texto → Reduzir Transparência.</li>
        <li><strong>Reduza efeitos de movimento</strong><br>Ajustes → Acessibilidade → Movimento → Reduzir Movimento.</li>
        <li><strong>Restaure o iPhone</strong><br>Último recurso: faça backup e restaure como novo dispositivo. Resolve 90% dos casos de lentidão de software.</li>
      </ol>
      <div class="tip">${IC_INFO}<div class="tip-text"><strong>Solução mais eficaz na maioria dos casos:</strong> Trocar a bateria. Com saúde acima de 80%, o iOS para de limitar o processador e o iPhone fica imediatamente mais rápido.</div></div>
      <blockquote>Se nenhuma dessas soluções resolver, pode haver um problema de hardware. Traga para a We Fix — o diagnóstico é gratuito.</blockquote>`
  },
  {
    slug: 'macbook-conserto-vale-pena',
    title: 'Vale a pena consertar o MacBook ou é melhor trocar?',
    subtitle: 'Um guia prático para decidir entre reparar seu MacBook ou investir em um novo.',
    cat: 'MacBook', catIcon: 'mac', coverIcon: 'mac',
    date: '8 Mai 2026', readTime: '5 min',
    keywords: 'consertar MacBook, reparo MacBook, vale a pena consertar MacBook, MacBook quebrado, assistência MacBook',
    tags: ['MacBook','reparo','conserto','Mac','vale a pena'],
    related: ['we-fix-assistencia-autorizada-apple-irp','garantia-apple-irp-diferenca','apple-watch-manutencao'],
    content: `
      <h2>A regra dos 50%</h2>
      <p>Se o custo do reparo ultrapassa <strong>50% do valor de revenda do MacBook</strong>, considere trocar. Se for menos, vale consertar.</p>
      <h2>Reparos que valem a pena</h2>
      <ul>
        <li><strong>Teclado quebrado ou travado</strong> — reparo simples, muito mais barato que trocar</li>
        <li><strong>Bateria fraca</strong> — prolonga a vida útil em 2-3 anos</li>
        <li><strong>Tela com manchas</strong> — troca de display é viável em modelos até 4 anos</li>
        <li><strong>Não liga / sem imagem</strong> — diagnóstico de placa pode revelar problema simples</li>
      </ul>
      <h2>Quando trocar pode ser melhor</h2>
      <ul>
        <li>MacBook com mais de 6 anos (peças difíceis de encontrar)</li>
        <li>Dano grave na placa-mãe com custo acima de R$ 2.000</li>
        <li>Processador Intel antigo que não suporta versões recentes do macOS</li>
      </ul>
      <div class="tip">${IC_INFO}<div class="tip-text">MacBooks com chip Apple Silicon (M1, M2, M3) têm vida útil muito longa. Um reparo de bateria ou teclado nesses modelos quase sempre vale a pena.</div></div>
      <h2>Diagnóstico gratuito na We Fix</h2>
      <p>Não sabe o que está errado com seu MacBook? Leve para a We Fix — o diagnóstico é gratuito e você recebe um orçamento detalhado sem compromisso de contratar o reparo.</p>
      <blockquote>Muitos MacBooks que chegam aqui como "sem conserto" saem funcionando normalmente.</blockquote>`
  },
  {
    slug: 'apple-watch-manutencao',
    title: 'Apple Watch arranhado ou com tela quebrada: como resolver',
    subtitle: 'Saiba quais reparos são possíveis no Apple Watch e quanto custam na We Fix.',
    cat: 'Apple Watch', catIcon: 'watch', coverIcon: 'watch',
    date: '5 Mai 2026', readTime: '3 min',
    keywords: 'Apple Watch tela quebrada, conserto Apple Watch, reparo Apple Watch, bateria Apple Watch, assistência Apple Watch',
    tags: ['Apple Watch','tela quebrada','reparo','watch','manutenção'],
    related: ['macbook-conserto-vale-pena','we-fix-assistencia-autorizada-apple-irp','garantia-apple-irp-diferenca'],
    content: `
      <h2>Apple Watch é possível consertar?</h2>
      <p>Sim! O Apple Watch tem construção compacta, mas a We Fix tem as ferramentas e peças certificadas para realizar reparos nos principais modelos.</p>
      <h2>Reparos disponíveis na We Fix</h2>
      <ul>
        <li><strong>Troca de tela</strong> — vidro arranhado ou display quebrado</li>
        <li><strong>Troca de bateria</strong> — autonomia caindo ou inchando</li>
        <li><strong>Botão lateral/coroa</strong> — não responde ou está travado</li>
        <li><strong>Exposição à água</strong> — diagnóstico e limpeza interna</li>
      </ul>
      <div class="highlight-box">
        <h4>${IC_TOOL} Modelos atendidos</h4>
        <ul>
          <li>Apple Watch Series 6, 7, 8 e 9</li>
          <li>Apple Watch SE (1ª e 2ª geração)</li>
          <li>Apple Watch Ultra e Ultra 2</li>
        </ul>
      </div>
      <div class="warning">${IC_ALERT}<div class="tip-text">A bateria inchada pode pressionar a tela e quebrá-la. Se notar o vidro levantando, procure a We Fix imediatamente.</div></div>
      <h2>Como solicitar orçamento</h2>
      <p>Entre em contato pelo WhatsApp com a foto do dano e receba um orçamento em minutos.</p>`
  }
];

function buildRelated(slugs) {
  return slugs.map(s => {
    const r = RELATED_DATA[s];
    if (!r) return '';
    return `<a href="/blog/${s}.html" class="related-card">
      <div class="related-img">${RELATED_ICONS[r.icon] || RELATED_ICONS.apple}</div>
      <div class="related-body"><h4>${r.title}</h4><span>Blog We Fix</span></div>
    </a>`;
  }).join('');
}

function buildHTML(art) {
  const relatedHTML = buildRelated(art.related || []);
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${art.title} | Blog We Fix</title>
<meta name="description" content="${art.subtitle}">
<meta name="keywords" content="${art.keywords}">
<meta name="author" content="We Fix - Assistência Técnica Autorizada Apple IRP">
<meta name="robots" content="index, follow">
<link rel="canonical" href="https://wefix.com.br/blog/${art.slug}.html">
<meta property="og:type" content="article">
<meta property="og:url" content="https://wefix.com.br/blog/${art.slug}.html">
<meta property="og:title" content="${art.title}">
<meta property="og:description" content="${art.subtitle}">
<meta property="og:image" content="https://wefix.com.br/images/og-blog.jpg">
<meta property="og:site_name" content="We Fix">
<meta property="og:locale" content="pt_BR">
<meta property="article:published_time" content="2026-${art.date.includes('Jun') ? '06' : '05'}-01">
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"Article","headline":"${art.title.replace(/"/g,'&quot;')}","description":"${art.subtitle.replace(/"/g,'&quot;')}","author":{"@type":"Organization","name":"We Fix"},"publisher":{"@type":"Organization","name":"We Fix - Assistência Técnica Autorizada Apple IRP","logo":{"@type":"ImageObject","url":"https://wefix.com.br/images/logowethree.svg"}},"mainEntityOfPage":"https://wefix.com.br/blog/${art.slug}.html"}
</script>
<link rel="stylesheet" href="/blog/blog.css">
</head>
<body>
${SVG_DEFS}
${HEADER}
<div class="breadcrumb">
  <a href="/blog/index.html">Blog</a>
  <span class="breadcrumb-sep">›</span>
  <span><svg width="12" height="12"><use href="#ic-${art.catIcon}"/></svg> ${art.cat}</span>
  <span class="breadcrumb-sep">›</span>
  <span style="color:var(--text2)">${art.title.slice(0,50)}${art.title.length > 50 ? '…' : ''}</span>
</div>
<div class="article-wrap">
  <article>
    <div class="article-hero">
      <span class="article-cat"><svg width="11" height="11"><use href="#ic-${art.catIcon}"/></svg> ${art.cat}</span>
      <h1 class="article-title">${art.title}</h1>
      <p class="article-subtitle">${art.subtitle}</p>
      <div class="article-meta">
        <span class="meta-pill"><svg width="12" height="12"><use href="#ic-user"/></svg> <strong>We Fix Blog</strong></span>
        <span class="meta-pill"><svg width="12" height="12"><use href="#ic-calendar"/></svg> ${art.date}</span>
        <span class="meta-pill"><svg width="12" height="12"><use href="#ic-clock"/></svg> ${art.readTime} de leitura</span>
      </div>
    </div>
    <div class="article-cover">${COVER_ICONS[art.coverIcon] || COVER_ICONS.apple}</div>
    <div class="article-body">${art.content}</div>
    <div class="cta-inline">
      <h3>Precisa de <span>reparo Apple?</span></h3>
      <p>We Fix é Assistência Técnica Autorizada Apple IRP. Peças originais, técnicos certificados e garantia Apple em todos os reparos.</p>
      <div class="cta-row">
        <a href="https://wa.me/5598991608500?text=Olá, li o artigo '${art.title.slice(0,40)}' no blog da We Fix e gostaria de um orçamento" class="cta-btn primary" target="_blank"><svg width="16" height="16"><use href="#ic-wpp"/></svg> Pedir Orçamento no WhatsApp</a>
        <a href="/iphones-novos.html" class="cta-btn secondary"><svg width="16" height="16"><use href="#ic-cart"/></svg> Ver iPhones</a>
      </div>
    </div>
    <div class="share-row">
      <span class="share-label">Compartilhar</span>
      <button class="share-btn wpp" onclick="shareWpp()"><svg width="14" height="14"><use href="#ic-wpp"/></svg> WhatsApp</button>
      <button class="share-btn" onclick="shareLink()"><svg width="14" height="14"><use href="#ic-link"/></svg> Copiar link</button>
    </div>
    <div class="article-tags">${art.tags.map(t => `<span class="atag">#${t}</span>`).join('')}</div>
    ${relatedHTML ? `<div class="related"><div class="related-label">Leia também</div><div class="related-grid">${relatedHTML}</div></div>` : ''}
  </article>
</div>
${FOOTER}
${SHARE_JS}
</body>
</html>`;
}

const dir = __dirname;
let count = 0;
for (const art of ARTICLES) {
  const filePath = path.join(dir, `${art.slug}.html`);
  fs.writeFileSync(filePath, buildHTML(art), 'utf8');
  console.log(`✓ ${art.slug}.html`);
  count++;
}
console.log(`\nGerados ${count} arquivos com sucesso.`);
