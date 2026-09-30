// content/auto-reply.js — watches the Shopee seller "Avaliações" page for
// the "Responder" modal and fills it with a random on-brand reply that
// mentions the customer by name and matches the star rating given.
// Adapted from a console snippet (CybernowAutoReplyShopee) into a content
// script gated by the "autoReplyEnabled" setting (toggle in the popup's
// options page instead of pasting into DevTools each time).
(function () {
  'use strict';

  let enabled = true;
  const FILLED_FLAG = 'data-mm-filled';

  const messages = {
    5: [
      'Que alegria receber isso, {nome}! Saber que sua memória especial agora tem um lugar de destaque na sua casa é exatamente o que nos move aqui no Ateliê Memoriarte. Obrigado pela confiança! 🌟',
      '{nome}, muito obrigado pela nota máxima! Cada peça sai do nosso ateliê com muito carinho, e é lindo saber que essa memória chegou até você do jeitinho que merecia. Volte sempre!',
      'Ficamos radiantes, {nome}! No Ateliê Memoriarte, acreditamos que momentos felizes merecem mais que a tela do celular, e é exatamente isso que sua avaliação confirma. Obrigado! 💛',
      'Obrigado, {nome}! Transformar suas memórias digitais em algo para tocar e viver todos os dias é a nossa missão, e ver que deu tudo certo é a nossa maior recompensa.',
      '{nome}, sua avaliação fez o nosso dia! Cuidamos de cada detalhe com carinho artesanal para que sua história vire o destaque da sua decoração. Muito obrigado pela confiança!',
      'Nossa, {nome}, que presente ler isso! Ficamos muito felizes que sua lembrança tenha ganhado vida em casa exatamente como você imaginou. Esperamos te ver por aqui de novo em breve! 🌟',
      'Muito obrigado pela nota, {nome}! É por clientes como você que seguimos apaixonados pelo que fazemos aqui no ateliê. Sua memória está em boas mãos, sempre!',
      '{nome}, ficamos muito felizes com sua avaliação! Cada foto que chega até nós vira um pedacinho de história tratado com todo o cuidado — e saber que isso se refletiu no resultado final não tem preço.',
      'Obrigado, {nome}! Aqui no Ateliê Memoriarte a gente não vende só impressão, vende sorrisos entregues na porta — e o seu sorriso é a nossa maior conquista hoje! 😊',
      '{nome}, que alegria saber que sua lembrança especial já está decorando sua casa com afeto! Obrigado por confiar no nosso trabalho, volte sempre para eternizar mais momentos!',
      'Muito obrigado pela avaliação, {nome}! Ver suas memórias saindo da galeria do celular e ganhando vida na sua decoração é exatamente o motivo de existirmos. Até a próxima! 🌟',
      '{nome}, obrigado pelo carinho na avaliação! Colocamos alma em cada peça que sai daqui, e saber que ela chegou até você com todo esse capricho nos deixa muito felizes. Volte sempre!',
    ],
    4: [
      'Obrigado pela sua avaliação, {nome}! Ficamos felizes que sua memória especial tenha chegado bem até você. Se tiver alguma sugestão para acertarmos ainda mais na próxima, é só nos chamar por aqui!',
      '{nome}, muito obrigado pela nota! No Ateliê Memoriarte estamos sempre buscando aprimorar cada detalhe do nosso trabalho, e seu feedback é muito bem-vindo para chegarmos nas 5 estrelas da próxima vez.',
      'Ficamos felizes que tenha gostado, {nome}! Cuidamos de cada peça com carinho artesanal, e adoraríamos saber se notou algo que possamos melhorar — é só nos contar pelo chat.',
      'Obrigado, {nome}! Saber que sua lembrança ganhou um lugar especial na sua decoração já nos deixa muito contentes. Qualquer detalhe que possamos aprimorar, estamos por aqui para ouvir!',
      '{nome}, agradecemos muito pela avaliação! Trabalhamos com carinho em cada pedido para transformar memórias em decoração com alma, e ficamos felizes que isso tenha chegado até você.',
      'Muito obrigado, {nome}! Ficamos satisfeitos que sua memória especial tenha ganhado vida do jeito que planejamos. Se quiser compartilhar mais sobre sua experiência, estamos à disposição!',
      'Obrigado pela nota, {nome}! No ateliê, cada foto é tratada como um pedacinho de história — é ótimo saber que o resultado te agradou. Continue nos acompanhando!',
      '{nome}, obrigado pelo carinho na avaliação! Ficamos felizes com o resultado e, se houver algo que possamos aperfeiçoar da próxima vez, será um prazer ouvir pelo chat.',
      'Ficamos contentes, {nome}! Transformar sua memória digital em algo para tocar e viver todos os dias é a nossa missão, e saber que deu tudo certo nos deixa muito felizes.',
      '{nome}, muito obrigado pela avaliação! Adoramos saber que sua lembrança já está decorando sua casa. Ficamos à disposição para deixar sua próxima experiência ainda mais especial.',
      'Obrigado, {nome}! Cada peça sai do Ateliê Memoriarte com bastante cuidado, e ficamos felizes que isso tenha refletido na sua experiência. Qualquer sugestão, estamos por aqui!',
      '{nome}, agradecemos pela nota! Ficamos felizes que sua memória tenha chegado bonita até você. Se notou algum ponto para melhorarmos, adoraríamos ouvir pelo chat da loja.',
    ],
    3: [
      'Obrigado pelo seu feedback, {nome}! No Ateliê Memoriarte levamos cada avaliação a sério, pois sua memória merece todo o cuidado. Se puder nos contar mais detalhes pelo chat, ficaremos felizes em ajudar!',
      '{nome}, agradecemos por avaliar sua compra. Percebemos que algo pode ter ficado a desejar no cuidado que sua memória merecia — ficamos à disposição no chat para entender melhor e resolver.',
      'Obrigado pela avaliação, {nome}. Sua opinião nos ajuda a aprimorar cada detalhe do nosso trabalho artesanal. Qualquer dúvida ou problema, é só nos chamar por aqui que vamos te ajudar!',
      '{nome}, obrigado por compartilhar sua experiência. Queremos que cada lembrança chegue com o mesmo capricho que colocamos em todas as peças — fique à vontade para nos chamar no chat.',
      'Agradecemos seu feedback, {nome}. Sabemos que ainda há espaço para melhorar e sua avaliação nos ajuda muito nesse processo de cuidar melhor de cada memória que chega até nós.',
      '{nome}, obrigado pela sinceridade na avaliação. Queremos sempre entregar suas memórias com o carinho que elas merecem — se quiser nos contar mais, é só chamar no chat!',
      'Obrigado, {nome}! Vamos usar seu feedback para melhorar cada vez mais o nosso trabalho artesanal. Se tiver algum ponto específico que gostaria de destacar, adoraríamos ouvir pelo chat.',
      '{nome}, agradecemos por avaliar. Percebemos que a experiência pode ter ficado abaixo do que você esperava dessa lembrança tão especial — conte com a gente pelo chat para ajudar a melhorar isso.',
      'Obrigado pela avaliação, {nome}. Toda opinião é muito valiosa para o nosso ateliê. Caso tenha alguma sugestão ou queira relatar algo específico sobre sua peça, estamos à disposição!',
      '{nome}, obrigado por dividir sua experiência conosco. Estamos sempre em busca de aprimorar o cuidado com cada memória, e feedbacks como o seu são essenciais nesse caminho.',
      'Agradecemos sua avaliação, {nome}. Ficaremos felizes em conversar mais sobre sua experiência pelo chat, caso queira nos contar detalhes que possam nos ajudar a melhorar.',
      '{nome}, obrigado pelo retorno! Vamos analisar com cuidado o que pode ser aprimorado no nosso trabalho. Se precisar de qualquer ajuda, nossa equipe está sempre disponível no chat.',
    ],
    2: [
      '{nome}, sentimos muito que sua memória especial não tenha chegado como você esperava. Ficamos à disposição no chat para entender o que aconteceu e resolver da melhor forma possível — sua satisfação é prioridade para nós!',
      'Obrigado por nos contar sobre sua experiência, {nome}. Lamentamos que não tenha sido como esperado, pois cada peça deveria chegar com todo o cuidado do nosso ateliê. Por favor, entre em contato pelo chat para resolvermos isso o quanto antes.',
      '{nome}, pedimos desculpas pelo ocorrido. Sua lembrança merecia mais cuidado do que recebeu — fale com a gente pelo chat da loja para que possamos ajudar a resolver o problema.',
      'Sentimos muito, {nome}. Não era essa a experiência que queríamos proporcionar com uma memória tão especial. Por favor, nos procure pelo chat para que possamos entender e corrigir o que for necessário.',
      '{nome}, lamentamos que sua avaliação não tenha sido positiva. Queremos muito reverter essa situação e cuidar melhor da sua memória — fique à vontade para nos chamar no chat a qualquer momento.',
      'Pedimos desculpas pelo transtorno, {nome}. Sua experiência com o Ateliê Memoriarte é muito importante para nós, e queremos entender melhor o que houve. Conte com a gente pelo chat da loja!',
      '{nome}, sentimos muito que algo tenha saído diferente do esperado. Estamos à disposição no chat para buscar uma solução justa e rápida para você e para sua memória.',
      'Lamentamos o ocorrido, {nome}. Queremos reverter essa impressão e garantir que sua lembrança receba o cuidado que merece — por favor, entre em contato conosco pelo chat para resolvermos juntos.',
      '{nome}, obrigado por relatar sua experiência. Vamos verificar o que houve com atenção e ficamos à disposição pelo chat para ajudar a resolver o quanto antes.',
      'Sentimos muito por isso, {nome}. Nosso objetivo é sempre transformar suas memórias em algo especial, então por favor nos procure no chat para que possamos entender e ajudar a resolver.',
      '{nome}, pedimos desculpas pela experiência abaixo do esperado. Estamos aqui para ajudar — é só nos chamar no chat que vamos buscar a melhor solução para você.',
      'Lamentamos muito, {nome}. Queremos entender o que aconteceu e corrigir isso o quanto antes, pois sua memória merece todo o nosso cuidado. Fique à vontade para nos procurar pelo chat da loja.',
    ],
    1: [
      '{nome}, sentimos muito pela sua experiência. Isso não reflete o padrão de cuidado que buscamos entregar aqui no Ateliê Memoriarte. Por favor, entre em contato com a gente pelo chat da loja para que possamos resolver o problema o quanto antes.',
      'Pedimos desculpas pelo transtorno, {nome}. Queremos entender o que houve com sua memória e corrigir o quanto antes — fale com a gente pelo chat, estamos à disposição para resolver isso da melhor forma.',
      '{nome}, lamentamos muito que sua experiência tenha sido essa. Sua satisfação e o cuidado com suas lembranças são prioridade para nós, então por favor nos procure pelo chat para que possamos reverter essa situação.',
      'Sentimos muito, {nome}. Não é assim que queremos que você se sinta em relação a uma memória tão especial. Por favor, nos chame pelo chat para que possamos resolver isso com urgência.',
      '{nome}, pedimos sinceras desculpas pelo ocorrido. Vamos analisar com atenção o que aconteceu e fazemos questão de resolver — entre em contato pelo chat, por favor.',
      'Lamentamos profundamente, {nome}. Sua memória merecia todo o carinho do nosso ateliê e queremos corrigir isso o quanto antes. Fique à vontade para nos procurar pelo chat da loja.',
      '{nome}, sentimos muito que sua experiência tenha sido tão negativa. Isso não é o que buscamos para nenhum cliente do Ateliê Memoriarte. Por favor, entre em contato conosco pelo chat para resolvermos juntos.',
      'Pedimos desculpas, {nome}. Levamos sua avaliação muito a sério e queremos entender exatamente o que aconteceu para evitar que se repita. Conte com a gente pelo chat!',
      '{nome}, lamentamos muito o ocorrido e queremos reverter essa situação o quanto antes. Por favor, nos procure pelo chat da loja para buscarmos uma solução justa para você e para sua memória.',
      'Sentimos muito por essa experiência, {nome}. Nosso compromisso é transformar suas memórias em algo especial, então por favor entre em contato conosco pelo chat para que possamos ajudar a resolver.',
      '{nome}, pedimos desculpas pelo ocorrido e agradecemos por nos avisar. Vamos apurar o que aconteceu com atenção — por favor, fale com a gente pelo chat para resolvermos isso.',
      'Lamentamos muito, {nome}. Queremos muito corrigir essa situação e garantir que sua próxima memória com a gente receba todo o cuidado que merece. Por favor, entre em contato pelo chat da loja assim que possível.',
    ],
  };

  function safeText(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function buildMessage(rating, name) {
    const safeRating = Math.max(1, Math.min(5, Number(rating) || 5));
    const pool = messages[safeRating] || messages[5];
    return pickRandom(pool).replace(/\{nome\}/g, name || 'cliente');
  }
  function extractCustomerName(modal) {
    const nameEl = modal.querySelector('span[class*="ml-[6px]"]');
    return safeText(nameEl);
  }
  function extractRating(modal) {
    const stars = modal.querySelectorAll('.eds-react-rate-star__front');
    let filled = 0;
    stars.forEach((star) => { if ((star.getAttribute('style') || '').includes('100%')) filled++; });
    return filled || 5;
  }
  function setNativeValue(element, value) {
    const prototype = Object.getPrototypeOf(element);
    const prototypeValueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
    const ownValueSetter = Object.getOwnPropertyDescriptor(element, 'value')?.set;
    if (prototypeValueSetter && ownValueSetter !== prototypeValueSetter) {
      prototypeValueSetter.call(element, value);
    } else {
      element.value = value;
    }
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function fillModal(modal) {
    const textarea = modal.querySelector('textarea[name="comment"]');
    if (!textarea) return false;
    const name = extractCustomerName(modal);
    const rating = extractRating(modal);
    setNativeValue(textarea, buildMessage(rating, name));
    modal.setAttribute(FILLED_FLAG, '1');
    return true;
  }
  function checkForModal(root) {
    if (!enabled) return;
    const forms = root.querySelectorAll ? root.querySelectorAll('form[data-testid="reply-modal"]') : [];
    forms.forEach((form) => {
      const modal = form.closest('.eds-react-modal__box') || form;
      if (modal.getAttribute(FILLED_FLAG)) return;
      fillModal(modal);
    });
  }

  let observer = null;
  function startObserver() {
    if (observer) return;
    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType !== Node.ELEMENT_NODE) return;
          checkForModal(node);
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  checkForModal(document.body);
  startObserver();

  chrome.storage.local.get({ autoReplyEnabled: true }, (items) => { enabled = items.autoReplyEnabled; });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.autoReplyEnabled) enabled = changes.autoReplyEnabled.newValue;
  });
})();
