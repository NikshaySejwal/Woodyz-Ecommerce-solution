(() => {
  function calculateEconomics(e, minContribution = 50) {
    const price = Number(e.price) || 0;
    const gstFactor = 1 + (Number(e.gst) || 0) / 100;
    const netSales = gstFactor > 0 ? price / gstFactor : 0;
    const marketplaceFee = price * (Number(e.feeRate) || 0) / 100;
    const returnReserve = (Number(e.returnRate) || 0) / 100 * (Number(e.returnCost) || 0);
    const fixedTotal = (Number(e.cost) || 0) + (Number(e.packaging) || 0)
      + (Number(e.fixedFee) || 0) + (Number(e.shipping) || 0)
      + (Number(e.ad) || 0) + returnReserve;
    const adjusted = netSales - marketplaceFee - fixedTotal;
    const marginCoefficient = gstFactor > 0
      ? 1 / gstFactor - (Number(e.feeRate) || 0) / 100
      : 0;
    const priceFloor = marginCoefficient > 0
      ? Math.ceil((fixedTotal + minContribution) / marginCoefficient)
      : null;
    const adRoom = netSales - marketplaceFee - (Number(e.cost) || 0)
      - (Number(e.packaging) || 0) - (Number(e.fixedFee) || 0)
      - (Number(e.shipping) || 0) - returnReserve;
    return {
      netSales,
      marketplaceFee,
      returnReserve,
      preAd: adjusted + (Number(e.ad) || 0),
      adjusted,
      priceFloor,
      breakEvenAcosGross: price > 0 ? adRoom / price * 100 : 0,
      breakEvenAcosNet: netSales > 0 ? adRoom / netSales * 100 : 0
    };
  }

  function normalizedDimension(value) {
    return String(value || '').toLowerCase()
      .replace(/[×*]/g, 'x')
      .replace(/centimet(?:er|re)s?/g, 'cm')
      .replace(/\s+/g, '')
      .replace(/[^a-z0-9.]/g, '');
  }

  function normalizedCountText(value) {
    return String(value || '').toLowerCase()
      .replace(/\b(pieces?|blocks?|parts?|components?|items?)\b/g, 'piece')
      .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g, word =>
        String(['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'].indexOf(word) + 1)
      )
      .replace(/[^\da-z]+/g, ' ')
      .trim();
  }

  function countFactAppears(fact, copy) {
    const actual = normalizedCountText(copy);
    const entries = String(fact || '').toLowerCase()
      .split(/\+|,|;|\band\b/).map(entry => {
        const match = entry.trim().match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+([a-z]+(?:\s+[a-z]+)*)/);
        if (!match) return null;
        const count = /^\d+$/.test(match[1])
          ? match[1]
          : String(['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'].indexOf(match[1]) + 1);
        const unit = normalizedCountText(match[2]).split(' ').at(-1);
        return { count, unit };
      }).filter(Boolean);
    return entries.length > 0 && entries.every(({ count, unit }) =>
      actual.includes(count) && actual.includes(unit)
    );
  }

  function ageFactAppears(fact, copy) {
    const age = String(fact || '').match(/\d+/)?.[0];
    if (!age) return normalizedCountText(copy).includes(normalizedCountText(fact));
    const text = String(copy || '').toLowerCase();
    return new RegExp(`\\b${age}\\b`).test(text)
      && /\b(age|aged|years?|yrs?|children|kids|suitable|above|older)\b/.test(text);
  }

  function validationForListing(product = {}) {
    const title = String(product.title || '');
    const bullets = String(product.bullets || '');
    const description = String(product.description || '');
    const backend = String(product.backend || '');
    const copy = `${title} ${bullets} ${description}`;
    const normalizedCopy = copy.toLowerCase();
    const hasCopy = Boolean(`${title}${bullets}${description}`.trim());
    const duplicateWords = backend.toLowerCase().split(/\s+/).filter((word, index, words) =>
      word.length > 3 && words.indexOf(word) !== index
    );
    const factCheck = (name, fact, visible, missingText) => ({
      name,
      detail: fact
        ? visible ? `Verified in draft: ${fact}` : `Fact entered, pending in draft copy: ${fact}`
        : missingText,
      status: !fact ? 'warn' : visible ? 'pass' : 'partial'
    });
    const dimensions = String(product.dimensions || '').trim();
    const components = String(product.components || '').trim();
    const age = String(product.age || '').trim();
    const material = String(product.material || '').trim();
    const checks = [
      factCheck('Exact dimensions', dimensions,
        Boolean(dimensions && normalizedDimension(copy).includes(normalizedDimension(dimensions))),
        'Add the real product dimensions.'),
      factCheck('Component count', components,
        Boolean(components && countFactAppears(components, copy)),
        'Tell the buyer exactly what is in the box.'),
      factCheck('Age guidance', age, Boolean(age && ageFactAppears(age, copy)),
        'Add the actual age suitability.'),
      factCheck('Material is accurate', material,
        Boolean(material && normalizedCopy.includes(material.toLowerCase())),
        'Make the actual material visible in the draft.'),
      {
        name: 'No empty promises',
        detail: /(?:\b(?:best|free shipping|guaranteed|safe|premium)\b|#\s*1\b|\b100%\s+original\b|\bnon-toxic\b)/i.test(copy)
          ? 'Verify promotional or safety claims before publishing.'
          : hasCopy ? 'No listed high-risk promise found.' : 'Draft copy is required to verify claims.',
        status: /(?:\b(?:best|free shipping|guaranteed|safe|premium)\b|#\s*1\b|\b100%\s+original\b|\bnon-toxic\b)/i.test(copy)
          ? 'warn' : hasCopy ? 'pass' : 'partial'
      },
      {
        name: 'Keyword hygiene',
        detail: duplicateWords.length
          ? `Repeated terms: ${[...new Set(duplicateWords)].slice(0, 3).join(', ')}`
          : hasCopy ? 'No obvious repeated backend terms.' : 'Draft copy is required to verify terms.',
        status: duplicateWords.length ? 'warn' : hasCopy ? 'pass' : 'partial'
      }
    ];
    const passCount = checks.filter(item => item.status === 'pass').length;
    const titleLength = title.length;
    const backendBytes = new TextEncoder().encode(backend).length;
    const score = hasCopy
      ? Math.max(0, Math.min(100, Math.round(
        (passCount / checks.length) * 62
        + Math.min(titleLength / 120, 1) * 18
        + Math.min(String(bullets).trim().split(/\s+/).filter(Boolean).length / 70, 1) * 12
        + (backendBytes > 0 && backendBytes <= 200 ? 8 : 0)
        - (titleLength > 200 ? 8 : 0)
      )))
      : 0;
    return { checks, passCount, score, backendBytes, duplicateWords, titleLength, hasCopy };
  }

  const STOP_WORDS = new Set([
    'a', 'an', 'the', 'and', 'or', 'for', 'with', 'from', 'that', 'this', 'these', 'those',
    'your', 'our', 'their', 'his', 'her', 'its', 'are', 'was', 'were', 'been', 'being',
    'have', 'has', 'had', 'not', 'but', 'you', 'all', 'can', 'will', 'would', 'should',
    'could', 'just', 'into', 'over', 'under', 'also', 'very', 'more', 'most', 'some',
    'such', 'only', 'per', 'use', 'using', 'used', 'made', 'set', 'new', 'item', 'items',
    'product', 'products', 'buy', 'shop', 'india', 'indian', 'pack', 'qty', 'pcs', 'pc',
    'etc', 'one', 'two', 'three', 'any', 'out', 'off', 'get', 'now', 'great', 'good',
    'nice', 'very', 'really', 'about', 'after', 'before', 'while', 'when', 'where',
    'what', 'which', 'who', 'whom', 'than', 'then', 'there', 'here', 'both', 'each',
    'well', 'like', 'look', 'looks', 'much', 'many', 'may', 'might', 'too', 'own',
    'same', 'other', 'does', 'did', 'done', 'way', 'make', 'makes', 'give', 'gives',
    'chat', 'history', 'helpful', 'report', 'verified', 'purchase', 'reviewed', 'review',
    'reviews', 'customer', 'amazon', 'stars', 'star', 'colour', 'color', 'person',
    'found', 'decorate', 'decorating', 'room', 'shud', 'bahut', 'ready', 'works', 'needed',
    'visible', 'search', 'results', 'january', 'february', 'march', 'april', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ]);

  const BANNED_PROMO_RULES = [
    { label: '#1', regex: /#\s*1\b/gi },
    { label: 'No. 1', regex: /\bno\.?\s*1\b/gi },
    { label: '100% original', regex: /\b100%\s+original\b/gi },
    { label: 'top rated', regex: /\btop[\s-]+rated\b/gi },
    { label: 'guaranteed', regex: /\bguaranteed\b/gi },
    { label: 'best', regex: /\bbest\b/gi },
    { label: 'free', regex: /(?<!-)\bfree(?:\s+(?:shipping|delivery|gift|return|returns))?\b/gi }
  ];

  const UNVERIFIED_CLAIM_TOKENS = new Set([
    'bis', 'en71', 'en', 'astm', 'isi', 'iso', 'certified', 'certification',
    'nontoxic', 'toxic', 'safety', 'safe', 'approved', 'tested', 'warranty'
  ]);

  const OBJECTION_PATTERNS = [
    { key: 'paint_finish', label: 'paint / finish quality', regex: /\b(paint|painted|color|colour|finish|peel\w*|chip\w*|fad\w*|scratch\w*)\b/i },
    { key: 'rough_edges', label: 'rough or sharp edges', regex: /\b(rough|splinter\w*|sharp|burr\w*|edge\w*|uneven)\b/i },
    { key: 'size_scale', label: 'smaller than expected / size', regex: /\b(smaller|tiny|mini|oversized|undersized|expected\s+bigger|expected\s+larger|too\s+small|very\s+small|small\s+size)\b/i },
    { key: 'missing_pieces', label: 'missing pieces / count mismatch', regex: /\b(missing|incomplete|fewer|less\s+pieces?|short\s+of|not\s+all\s+pieces?)\b/i },
    { key: 'packaging_damage', label: 'packaging / transit damage', regex: /\b(packag\w*|damaged|broken|crack\w*|dent\w*|crushed|torn\s+box)\b/i },
    { key: 'build_quality', label: 'build durability', regex: /\b(flimsy|fragile|cheap|thin|weak|loose|glue|detach\w*)\b/i },
    { key: 'odor', label: 'finish odor / smell', regex: /\b(smell\w*|odor|odour|fumes?)\b/i },
    { key: 'instructions', label: 'missing or unclear instructions', regex: /\b(instruction\w*|manual|guide)\b/i }
  ];

  const NEGATIVE_CUE_REGEX = /\b(poor|bad|worst|issue|problem|disappoint\w*|broken|damaged|missing|rough|sharp|splinter\w*|peel\w*|chip\w*|fad\w*|flimsy|fragile|cheap|thin|weak|loose|smaller|tiny|too\s+small|very\s+small|scratch\w*|smell\w*|odor|odour|crack\w*|dent\w*|incomplete|uneven|return\w*|refund\w*|complaint\w*)\b/i;
  const AMBIGUOUS_OBJECTION_KEYS = new Set(['paint_finish', 'packaging_damage', 'instructions']);

  function escapeRegex(value) {
    return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function stemToken(token) {
    const word = String(token || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (word.length <= 3) return word;
    if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
    if (/(ches|shes|xes|zes|sses)$/.test(word) && word.length > 4) return word.slice(0, -2);
    if (word.endsWith('s') && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
    return word;
  }

  function filterLinkedSources(sources, productId) {
    const list = Array.isArray(sources) ? sources : [];
    const target = String(productId || '').trim();
    if (!target) return list;
    return list.filter(source => String(source?.productId || '').trim() === target);
  }

  function extractCompetitorBrands(sources, ownBrand = '') {
    const own = String(ownBrand || '').trim().toLowerCase();
    const ignored = new Set(['generic', 'unbranded', 'na', 'n/a', 'none', 'unknown', 'brand']);
    const seen = new Set();
    const brands = [];
    const addBrand = raw => {
      const value = String(raw || '').replace(/\s+/g, ' ').trim();
      const lower = value.toLowerCase();
      if (!value || value.length < 2 || lower === own || ignored.has(lower) || seen.has(lower)) return;
      seen.add(lower);
      brands.push(value);
    };
    for (const source of sources || []) {
      addBrand(source?.brand);
      if (Array.isArray(source?.results)) {
        for (const item of source.results) addBrand(item?.brand);
      }
    }
    return brands.sort((a, b) => b.length - a.length);
  }

  function cleanTextAndTrack(text, competitorBrands = []) {
    let cleaned = String(text || '');
    const brandsStripped = [];
    const bannedStripped = [];
    for (const brand of competitorBrands) {
      const regex = new RegExp(`(?<![a-z0-9])${escapeRegex(brand)}(?![a-z0-9])`, 'gi');
      if (regex.test(cleaned)) {
        brandsStripped.push(brand);
        cleaned = cleaned.replace(regex, ' ');
      }
    }
    for (const rule of BANNED_PROMO_RULES) {
      if (rule.regex.test(cleaned)) {
        bannedStripped.push(rule.label);
        cleaned = cleaned.replace(rule.regex, ' ');
      }
      rule.regex.lastIndex = 0;
    }
    cleaned = cleaned.replace(/\s+/g, ' ').replace(/^[\s,|/:-]+|[\s,|/:-]+$/g, '').trim();
    return { cleaned, brandsStripped, bannedStripped };
  }

  function tokenizeWords(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^\w\s-]/g, ' ')
      .split(/\s+/)
      .map(token => token.replace(/^-+|-+$/g, ''))
      .filter(token => token.length >= 2 && /[a-z0-9]/.test(token));
  }

  function extractSourceFields(source) {
    const titles = [];
    const bullets = [];
    const reviews = [];
    if (source?.title) titles.push(String(source.title));
    if (Array.isArray(source?.results)) {
      for (const item of source.results) {
        if (item?.title) titles.push(String(item.title));
      }
    }
    if (Array.isArray(source?.bullets)) {
      bullets.push(...source.bullets.map(item => String(item || '')).filter(Boolean));
    } else if (typeof source?.bullets === 'string' && source.bullets.trim()) {
      bullets.push(...source.bullets.split(/\n+/).map(item => item.trim()).filter(Boolean));
    }
    if (Array.isArray(source?.reviews)) {
      for (const review of source.reviews) {
        const text = typeof review === 'string' ? review : (review?.text || review?.body || review?.reviewText || '');
        if (text) reviews.push({ text: String(text), rating: Number(review?.rating) || 0 });
      }
    }
    if (typeof source?.reviewText === 'string' && source.reviewText.trim()) {
      reviews.push({ text: source.reviewText, rating: Number(source?.rating) || 0 });
    } else if (!reviews.length && typeof source?.text === 'string' && source.text.trim() && !source.text.trim().startsWith('{')) {
      reviews.push({ text: source.text, rating: Number(source?.rating) || 0 });
    }
    return { titles, bullets, reviews };
  }

  function isBlockedToken(token, ownBrandStems, bannedTokenStems) {
    const stem = stemToken(token);
    if (!stem || stem.length < 3) return true;
    if (/^\d+$/.test(stem)) return true;
    if (UNVERIFIED_CLAIM_TOKENS.has(token) || UNVERIFIED_CLAIM_TOKENS.has(stem)) return true;
    if (ownBrandStems.has(stem) || bannedTokenStems.has(stem)) return true;
    return false;
  }

  function analyzeCompetitorCopy(product = {}, sources = []) {
    const scopedSources = filterLinkedSources(sources, product.productId);
    const competitorBrands = extractCompetitorBrands(scopedSources, product.brand);
    const ownBrandStems = new Set(tokenizeWords(product.brand).map(stemToken));
    const bannedTokenStems = new Set(['best', 'free', 'guaranteed', 'original', 'toprated']);
    const brandTokenStems = new Set(competitorBrands.flatMap(brand => tokenizeWords(brand).map(stemToken)));
    const brandsStrippedSet = new Set();
    const bannedStrippedSet = new Set();
    const ngramMap = new Map();
    const objectionMap = new Map();

    const recordNgram = (tokens, sourceIndex, sourceKind) => {
      const stems = tokens.map(stemToken);
      const key = stems.join(' ');
      if (!ngramMap.has(key)) {
        ngramMap.set(key, {
          key,
          stems,
          phrase: tokens.join(' '),
          count: 0,
          sourceIds: new Set(),
          inCatalog: false,
          n: tokens.length,
          variants: new Map()
        });
      }
      const entry = ngramMap.get(key);
      entry.count += 1;
      entry.sourceIds.add(sourceIndex);
      if (sourceKind === 'catalog') entry.inCatalog = true;
      const surface = tokens.join(' ');
      entry.variants.set(surface, (entry.variants.get(surface) || 0) + 1);
    };

    const recordObjections = (reviewText, rating) => {
      const sentences = String(reviewText || '').split(/[.!?\n]+/).map(s => s.trim()).filter(Boolean);
      for (const sentence of sentences) {
        const lower = sentence.toLowerCase();
        const isNegative = (rating > 0 && rating <= 3) || NEGATIVE_CUE_REGEX.test(lower);
        for (const pattern of OBJECTION_PATTERNS) {
          const match = lower.match(pattern.regex);
          if (!match) continue;
          const prefix = lower.slice(Math.max(0, match.index - 14), match.index);
          if (/\b(no|not|zero|without)\s+$/.test(prefix)) continue;
          if (AMBIGUOUS_OBJECTION_KEYS.has(pattern.key) && !isNegative) continue;
          const existing = objectionMap.get(pattern.key) || {
            key: pattern.key,
            label: pattern.label,
            count: 0,
            excerpt: sentence.slice(0, 120)
          };
          existing.count += 1;
          objectionMap.set(pattern.key, existing);
        }
      }
    };

    scopedSources.forEach((source, sourceIndex) => {
      const fields = extractSourceFields(source);
      const typedSegments = [
        ...fields.titles.map(text => ({ text, sourceKind: 'catalog' })),
        ...fields.bullets.map(text => ({ text, sourceKind: 'catalog' })),
        ...fields.reviews.map(item => ({ text: item.text, sourceKind: 'review' }))
      ];
      for (const review of fields.reviews) {
        recordObjections(review.text, review.rating);
      }
      for (const { text: raw, sourceKind } of typedSegments) {
        const result = cleanTextAndTrack(raw, competitorBrands);
        result.brandsStripped.forEach(brand => brandsStrippedSet.add(brand));
        result.bannedStripped.forEach(term => bannedStrippedSet.add(term));
        const words = tokenizeWords(result.cleaned);
        for (let i = 0; i < words.length; i += 1) {
          for (let n = 1; n <= 3 && i + n <= words.length; n += 1) {
            const slice = words.slice(i, i + n);
            const first = slice[0];
            const last = slice[slice.length - 1];
            if (STOP_WORDS.has(first) || STOP_WORDS.has(last)) continue;
            if (slice.some(tok => isBlockedToken(tok, ownBrandStems, bannedTokenStems) || brandTokenStems.has(stemToken(tok)))) {
              continue;
            }
            if (n > 1 && slice.some(tok => tok.length < 2)) continue;
            if (slice.length === 2 && stemToken(slice[0]) === stemToken(slice[1])) continue;
            recordNgram(slice, sourceIndex, sourceKind);
          }
        }
      }
    });

    const observedTerms = [...ngramMap.values()].map(entry => {
      const phrase = [...entry.variants.entries()].sort((a, b) => b[1] - a[1])[0][0];
      return {
        phrase,
        key: entry.key,
        stems: entry.stems,
        n: entry.n,
        count: entry.count,
        sourceCount: entry.sourceIds.size,
        inCatalog: entry.inCatalog,
        evidence: 'Observed'
      };
    }).sort((a, b) => {
      if (b.inCatalog !== a.inCatalog) return b.inCatalog ? 1 : -1;
      if (b.sourceCount !== a.sourceCount) return b.sourceCount - a.sourceCount;
      if (b.count !== a.count) return b.count - a.count;
      return b.n - a.n || a.phrase.localeCompare(b.phrase);
    });

    const currentTitleStems = new Set(tokenizeWords(product.title).map(stemToken));
    const missingFromTitle = observedTerms.filter(term =>
      term.stems.some(stem => !currentTitleStems.has(stem))
    );
    const reviewObjections = [...objectionMap.values()].sort((a, b) => b.count - a.count);

    return {
      linkedSourceCount: scopedSources.length,
      competitorBrands,
      brandsStripped: [...brandsStrippedSet],
      bannedStripped: [...bannedStrippedSet],
      observedTerms,
      missingFromTitle,
      reviewObjections
    };
  }

  function dedupeTitleParts(parts, maxChars) {
    const usedStems = new Set();
    const out = [];
    const duplicatesRemoved = [];
    const isSeparatorOrNumber = token => /^[x×*.\d-]+$/i.test(token) || /^(cm|mm|in|kg|gm?)$/i.test(token);
    for (const part of parts) {
      const rawTokens = String(part || '').trim().split(/\s+/).filter(Boolean);
      const kept = [];
      for (const token of rawTokens) {
        if (isSeparatorOrNumber(token)) {
          kept.push(token);
          continue;
        }
        const stem = stemToken(token);
        if (!stem) {
          kept.push(token);
          continue;
        }
        if (usedStems.has(stem)) {
          duplicatesRemoved.push(token);
          continue;
        }
        usedStems.add(stem);
        kept.push(token);
      }
      const chunk = kept.join(' ').trim();
      if (!chunk) continue;
      const next = out.length ? `${out.join(' ')} ${chunk}` : chunk;
      if (next.length > maxChars) continue;
      out.push(chunk);
    }
    return { text: out.join(' '), duplicatesRemoved };
  }

  function fitUtf8Bytes(tokens, maxBytes) {
    const encoder = new TextEncoder();
    const kept = [];
    for (const token of tokens) {
      const candidate = kept.length ? `${kept.join(' ')} ${token}` : token;
      if (encoder.encode(candidate).length > maxBytes) break;
      kept.push(token);
    }
    const text = kept.join(' ');
    return { text, bytes: encoder.encode(text).length };
  }

  function inferCategoryBenefit(product = {}) {
    const context = `${product.productType || ''} ${product.name || ''} ${product.category || ''} ${product.useCase || ''} ${product.mainFeature || ''}`.toLowerCase();
    if (/sort/.test(context)) return 'sorting and early shape-recognition play';
    if (/stack/.test(context)) return 'stacking, balance and coordination play';
    if (/montessori/.test(context)) return 'Montessori-style hands-on learning';
    if (/paint|diy|craft/.test(context)) return 'DIY painting and creative craft projects';
    if (/corporate\s*gift|gift/.test(context)) return 'thoughtful gifting and presentation';
    return '';
  }

  function generateListingDraft(product = {}, sources = [], options = {}) {
    const titleMaxChars = Math.max(40, Math.min(300, Number(options.titleMaxChars) || 160));
    const backendMaxBytes = Math.max(40, Math.min(500, Number(options.backendMaxBytes) || 200));
    const analysis = analyzeCompetitorCopy(product, sources);
    const cleanField = value => {
      const result = cleanTextAndTrack(value, analysis.competitorBrands);
      return result.cleaned;
    };

    const brand = cleanField(product.brand);
    const productType = cleanField(product.productType || product.name);
    const mainFeature = cleanField(product.mainFeature || product.uspDifferentiator);
    const material = cleanField(product.material);
    const finishOrCraft = cleanField(product.finishOrCraft);
    const size = cleanField(product.size);
    const dimensions = cleanField(product.dimensions);
    const components = cleanField(product.components);
    const useCase = cleanField(product.useCase);
    const age = cleanField(product.age);
    const usp = cleanField(product.uspDifferentiator);
    const complianceNote = cleanField(product.complianceNote);
    const category = cleanField(product.category);

    // 1. Title: Brand + Product Type + Main Feature + Material / Size / Use + 2-3 missing Observed phrases
    const baseParts = [
      brand,
      productType,
      mainFeature,
      material,
      size || dimensions,
      useCase
    ].filter(Boolean);
    const baseBuilt = dedupeTitleParts(baseParts, titleMaxChars);
    const titleStems = new Set(
      tokenizeWords(baseBuilt.text).flatMap(tok => [stemToken(tok), ...tok.split('-').map(stemToken)]).filter(Boolean)
    );
    const addedObservedTerms = [];
    const keywordCandidates = analysis.missingFromTitle.filter(term =>
      term.inCatalog && !NEGATIVE_CUE_REGEX.test(term.phrase)
    );
    const candidateObserved = keywordCandidates
      .filter(term => term.n >= 2 || term.count >= 2)
      .concat(keywordCandidates.filter(term => term.n === 1 && term.count < 2));

    let titleText = baseBuilt.text;
    const titleDuplicates = [...baseBuilt.duplicatesRemoved];
    for (const term of candidateObserved) {
      if (addedObservedTerms.length >= 3) break;
      const newTokens = term.phrase.split(/\s+/).filter(tok =>
        !STOP_WORDS.has(tok.toLowerCase())
        && !titleStems.has(stemToken(tok))
        && !tok.split('-').some(part => part.length >= 4 && titleStems.has(stemToken(part)))
      );
      if (!newTokens.length) continue;
      const addition = newTokens.join(' ');
      const next = titleText ? `${titleText} ${addition}` : addition;
      if (next.length > titleMaxChars) continue;
      titleText = next;
      newTokens.forEach(tok => {
        titleStems.add(stemToken(tok));
        tok.split('-').forEach(part => { if (part) titleStems.add(stemToken(part)); });
      });
      addedObservedTerms.push(newTokens.join(' '));
    }

    // 2. Five Feature-Benefit Bullets (Feature: Customer benefit)
    const materialParts = [material, finishOrCraft].filter(Boolean);
    const bullet1 = materialParts.length
      ? {
        id: 'material',
        label: 'Material & Craft',
        text: `Material & Craft: Built from ${materialParts.join(' with ')}, giving buyers verified material clarity${usp ? ` and ${usp}` : ''}.`,
        evidenceTag: 'Verified fact',
        verified: true
      }
      : {
        id: 'material',
        label: 'Material & Craft',
        text: 'Material & Craft: Add verified material and finish (e.g., MDF, Pine, Plywood, laser-cut, CNC, UV print) before publishing — Unverified — confirm before publishing.',
        evidenceTag: 'Unverified',
        verified: false
      };

    const inferredBenefit = inferCategoryBenefit(product);
    const useValue = useCase || inferredBenefit || category;
    let bullet2;
    if (useValue && age) {
      bullet2 = {
        id: 'useCase',
        label: 'Play / Use-Case Value',
        text: `Use-Case Value: Designed for ${useValue} for ${age}, matching the buyer's real activity and age needs.`,
        evidenceTag: 'Verified fact',
        verified: true
      };
    } else if (useValue && !age) {
      bullet2 = {
        id: 'useCase',
        label: 'Play / Use-Case Value',
        text: `Use-Case Value: Suited for ${useValue}. Age suitability not entered — Unverified — confirm before publishing.`,
        evidenceTag: 'Unverified',
        verified: false
      };
    } else if (!useValue && age) {
      bullet2 = {
        id: 'useCase',
        label: 'Play / Use-Case Value',
        text: `Use-Case Value: Intended for ${age}; add the specific play or gifting use case — Unverified — confirm before publishing.`,
        evidenceTag: 'Unverified',
        verified: false
      };
    } else {
      bullet2 = {
        id: 'useCase',
        label: 'Play / Use-Case Value',
        text: 'Use-Case Value: Add the verified use case and age suitability (never guess age ratings) — Unverified — confirm before publishing.',
        evidenceTag: 'Unverified',
        verified: false
      };
    }

    const bullet3 = dimensions
      ? {
        id: 'dimensions',
        label: 'Dimensions & Scale',
        text: `Dimensions & Scale: Measures ${dimensions}${size ? ` (${size})` : ''}, helping buyers judge real scale upfront to prevent smaller-than-expected returns.`,
        evidenceTag: 'Verified fact',
        verified: true
      }
      : {
        id: 'dimensions',
        label: 'Dimensions & Scale',
        text: `Dimensions & Scale: ${size ? `Variant ${size} noted; add exact L × W × H cm` : 'Add exact L × W × H cm dimensions'} to prevent smaller-than-expected returns — Unverified — confirm before publishing.`,
        evidenceTag: 'Unverified',
        verified: false
      };

    const bullet4 = components
      ? {
        id: 'contents',
        label: 'In the Box',
        text: `In the Box: Includes ${components}, setting an exact piece count before checkout to reduce missing-piece complaints.`,
        evidenceTag: 'Verified fact',
        verified: true
      }
      : {
        id: 'contents',
        label: 'In the Box',
        text: 'In the Box: Add exact piece and component count (e.g., 1 board + 6 pieces) to prevent missing-piece complaints — Unverified — confirm before publishing.',
        evidenceTag: 'Unverified',
        verified: false
      };

    const topObjection = analysis.reviewObjections[0] || null;
    let bullet5;
    if (topObjection) {
      bullet5 = {
        id: 'objection',
        label: 'Buyer Objection / Gifting Fit',
        text: `Buyer Objection Check: Linked competitor reviews mention ${topObjection.label}; state clearly how your item handles this${complianceNote ? ` (${complianceNote})` : ''} — Unverified — confirm before publishing.`,
        evidenceTag: 'Unverified',
        verified: false
      };
    } else if (complianceNote || (useCase && /gift/i.test(useCase))) {
      bullet5 = {
        id: 'objection',
        label: 'Buyer Objection / Gifting Fit',
        text: `Gifting & Care: ${complianceNote || `Practical choice for ${useCase}`}; inspect items before use and follow standard dry-clean care.`,
        evidenceTag: complianceNote ? 'Verified fact' : 'AI recommendation',
        verified: Boolean(complianceNote)
      };
    } else {
      bullet5 = {
        id: 'objection',
        label: 'Buyer Objection / Gifting Fit',
        text: 'Gifting & Care: Add verified packaging, care, or gifting notes (do not claim BIS/EN71/non-toxic without proof) — Unverified — confirm before publishing.',
        evidenceTag: 'Unverified',
        verified: false
      };
    }

    const bullets = [bullet1, bullet2, bullet3, bullet4, bullet5];
    const bulletsText = bullets.map(bullet => bullet.text).join('\n');

    // 3. Description: always generate a structured 3-part draft
    const overviewSubject = [brand, productType || 'product'].filter(Boolean).join(' ');
    const overviewParts = [
      `Overview: ${overviewSubject}`,
      mainFeature ? `featuring ${mainFeature}` : '',
      useValue ? `for ${useValue}` : '',
      materialParts.length ? `made from ${materialParts.join(' with ')}` : ''
    ].filter(Boolean);
    const specLines = [
      material ? `- Material: ${material}` : '- Material: [Confirm before publishing]',
      finishOrCraft ? `- Finish / Craft: ${finishOrCraft}` : null,
      dimensions ? `- Exact dimensions: ${dimensions}` : '- Exact dimensions: [Confirm L × W × H cm before publishing]',
      size ? `- Size / Variant: ${size}` : null,
      components ? `- In the box: ${components}` : '- In the box: [Confirm exact piece count before publishing]',
      age ? `- Age suitability: ${age}` : null,
      complianceNote ? `- Compliance / verification note: ${complianceNote}` : null
    ].filter(Boolean);
    const careNote = topObjection
      ? `Gifting & Care: Store in a dry place and wipe gently with a clean dry cloth. Before publishing, verify your listing copy clearly addresses buyer feedback about ${topObjection.label}.`
      : 'Gifting & Care: Store in a dry place and wipe gently with a clean dry cloth. Confirm packaging details, dimensions, and component count against the physical product before publishing.';
    const descriptionText = `${overviewParts.join(' ')}.\n\nKey Specifications:\n${specLines.join('\n')}\n\n${careNote}`;

    // 4. Backend Search Terms: ONLY unused Observed competitor terms not in Title/Bullets
    const usedInFrontStems = new Set([
      ...tokenizeWords(titleText),
      ...tokenizeWords(bulletsText)
    ].map(stemToken));
    const backendTokens = [];
    const backendSeenStems = new Set();
    let backendDuplicatesRemoved = 0;

    const hasCatalogTerms = analysis.observedTerms.some(term => term.inCatalog);
    for (const term of analysis.observedTerms) {
      if ((hasCatalogTerms && !term.inCatalog) || NEGATIVE_CUE_REGEX.test(term.phrase)) continue;
      for (const token of term.phrase.split(/\s+/)) {
        const lower = token.toLowerCase();
        const stem = stemToken(token);
        if (!stem || STOP_WORDS.has(lower)) continue;
        if (usedInFrontStems.has(stem)) {
          backendDuplicatesRemoved += 1;
          continue;
        }
        if (backendSeenStems.has(stem)) {
          backendDuplicatesRemoved += 1;
          continue;
        }
        backendSeenStems.add(stem);
        backendTokens.push(lower);
      }
    }
    const backendFitted = fitUtf8Bytes(backendTokens, backendMaxBytes);

    return {
      title: {
        text: titleText,
        length: titleText.length,
        maxChars: titleMaxChars,
        withinLimit: titleText.length <= titleMaxChars,
        addedObservedTerms,
        evidenceTag: addedObservedTerms.length ? 'Observed' : (baseParts.length ? 'Verified fact' : 'Unverified'),
        note: `Editable guideline: ${titleMaxChars} chars (not a universal marketplace limit).`
      },
      bullets,
      description: {
        text: descriptionText,
        evidenceTag: 'AI recommendation',
        note: 'Structured 3-part draft (overview, key specifications, gifting/care notes).'
      },
      backend: {
        text: backendFitted.text,
        bytes: backendFitted.bytes,
        maxBytes: backendMaxBytes,
        withinLimit: backendFitted.bytes <= backendMaxBytes,
        evidenceTag: backendFitted.text ? 'Observed' : 'Unverified',
        note: `Amazon.in default guideline: ${backendMaxBytes} UTF-8 bytes — verify current limit in Seller Central.`
      },
      why: {
        linkedSourceCount: analysis.linkedSourceCount,
        missingTermsFound: analysis.missingFromTitle.slice(0, 6).map(item => `${item.phrase} (${item.count})`),
        addedTitleTerms: addedObservedTerms,
        brandsStripped: analysis.brandsStripped,
        bannedStripped: analysis.bannedStripped,
        duplicatesRemoved: titleDuplicates.length + backendDuplicatesRemoved,
        reviewObjections: analysis.reviewObjections.slice(0, 3)
      }
    };
  }

  function suggestMarketplaceQueries(product = {}) {
    const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
    const core = clean(product.productType || product.name);
    const material = clean(product.material);
    const feature = clean(product.mainFeature);
    const useCase = clean(product.useCase);
    const category = clean(product.category);
    const raw = [
      { label: 'Core product', query: [material, core].filter(Boolean).join(' ') },
      { label: 'Product + feature', query: [core, feature].filter(Boolean).join(' ') },
      { label: 'Product + use case', query: [core, useCase].filter(Boolean).join(' ') },
      { label: 'Category + material', query: [material, category].filter(Boolean).join(' ') },
      { label: 'Exact product type', query: core }
    ];
    const seen = new Set();
    return raw.map(item => ({ ...item, query: clean(item.query) })).filter(item => {
      const key = item.query.toLowerCase();
      if (!item.query || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).map(item => ({
      ...item,
      amazonUrl: `https://www.amazon.in/s?k=${encodeURIComponent(item.query)}`,
      flipkartUrl: `https://www.flipkart.com/search?q=${encodeURIComponent(item.query)}`
    }));
  }

  function inferCaptureCategory(capture = {}) {
    const existing = String(capture.category || '').trim();
    if (existing) return existing;
    const text = `${capture.title || ''} ${capture.description || ''}`.toLowerCase();
    if (/montessori|shape\s*sort|stack|puzzle|flash\s*card|toddler|learning\s*toy/.test(text)) return 'Montessori & Learning';
    if (/diy|paint|craft|cutout|mdf\s*base|art\s*kit/.test(text)) return 'DIY & Craft';
    if (/desk\s*organ|pen\s*holder|coaster|stand|office|caddy/.test(text)) return 'Home & Desk Decor';
    if (/gift|hamper|corporate|keychain|keepsake/.test(text)) return 'Gifting';
    if (/wood|pine|plywood|mdf/.test(text)) return 'Wooden Products';
    return 'Uncategorized';
  }

  function autoCategorizeCapture(capture = {}, products = [], corrections = {}) {
    const captureText = `${capture.title || ''} ${capture.category || ''} ${capture.material || ''}`;
    const captureStems = new Set(
      tokenizeWords(captureText).filter(tok => !STOP_WORDS.has(tok)).map(stemToken).filter(Boolean)
    );
    const suggestedCategory = inferCaptureCategory(capture);
    const key = String(capture.key || '').toLowerCase();
    if (key && corrections[key]) {
      const remembered = products.find(p => p.id === corrections[key] || p.productId === corrections[key]);
      if (remembered) {
        return {
          matchedProductId: remembered.id || remembered.productId,
          matchedProductName: remembered.name || remembered.sku || 'Untitled SKU',
          suggestedCategory,
          confidence: 98,
          status: 'auto_matched',
          reason: 'Remembered correction'
        };
      }
    }
    for (const [pattern, productId] of Object.entries(corrections || {})) {
      if (pattern && captureText.toLowerCase().includes(pattern.toLowerCase())) {
        const remembered = products.find(p => p.id === productId || p.productId === productId);
        if (remembered) {
          return {
            matchedProductId: remembered.id || remembered.productId,
            matchedProductName: remembered.name || remembered.sku || 'Untitled SKU',
            suggestedCategory,
            confidence: 95,
            status: 'auto_matched',
            reason: `Matched rule "${pattern}"`
          };
        }
      }
    }

    let best = null;
    for (const product of products || []) {
      const productText = `${product.productType || ''} ${product.name || ''} ${product.category || ''} ${product.material || ''} ${product.useCase || ''}`;
      const productStems = [...new Set(
        tokenizeWords(productText).filter(tok => !STOP_WORDS.has(tok)).map(stemToken).filter(tok => tok.length >= 3)
      )];
      if (!productStems.length) continue;
      const matches = productStems.filter(stem => captureStems.has(stem)).length;
      const ratio = matches / productStems.length;
      const confidence = Math.min(96, Math.round(ratio * 100));
      if (!best || confidence > best.confidence) {
        best = {
          matchedProductId: product.id || product.productId,
          matchedProductName: product.name || product.sku || 'Untitled SKU',
          confidence,
          matches
        };
      }
    }

    if (!best || best.confidence < 40) {
      return {
        matchedProductId: null,
        matchedProductName: '',
        suggestedCategory,
        confidence: best ? best.confidence : 0,
        status: 'unassigned',
        reason: 'Low keyword overlap with existing SKUs'
      };
    }
    return {
      matchedProductId: best.matchedProductId,
      matchedProductName: best.matchedProductName,
      suggestedCategory,
      confidence: best.confidence,
      status: best.confidence >= 75 ? 'auto_matched' : 'needs_confirmation',
      reason: `${best.matches} matching product term${best.matches === 1 ? '' : 's'}`
    };
  }

  function compareWithCompetitors(product = {}, sources = []) {
    const scoped = filterLinkedSources(sources, product.productId);
    const analysis = analyzeCompetitorCopy(product, scoped);
    const myBullets = String(product.bullets || '').split('\n').map(line => line.trim()).filter(Boolean);
    const myProduct = {
      name: String(product.name || product.productType || '').trim(),
      brand: String(product.brand || '').trim(),
      title: String(product.title || '').trim(),
      titleLength: String(product.title || '').trim().length,
      material: String(product.material || '').trim(),
      dimensions: String(product.dimensions || '').trim(),
      components: String(product.components || '').trim(),
      bulletCount: myBullets.length
    };
    const competitors = scoped.map(source => {
      const fields = extractSourceFields(source);
      const topObjection = (() => {
        const revText = fields.reviews.map(r => r.text).join('\n');
        for (const pattern of OBJECTION_PATTERNS) {
          if (revText && pattern.regex.test(revText) && NEGATIVE_CUE_REGEX.test(revText)) return pattern.label;
        }
        return '';
      })();
      return {
        title: String(source.title || '').trim(),
        brand: String(source.brand || '').trim(),
        price: String(source.price || '').trim(),
        rating: String(source.rating || '').trim(),
        reviewCount: String(source.reviewCount || '').trim(),
        material: String(source.material || '').trim(),
        dimensions: String(source.dimensions || '').trim(),
        components: String(source.components || '').trim(),
        bulletCount: fields.bullets.length,
        reviewSampleCount: fields.reviews.length,
        topObjection,
        sourceUrl: String(source.sourceUrl || '').trim()
      };
    });

    const totalComp = competitors.length;
    const withDimensions = competitors.filter(c => c.dimensions).length;
    const withComponents = competitors.filter(c => c.components).length;
    const withMaterial = competitors.filter(c => c.material).length;
    const avgTitleLen = totalComp
      ? Math.round(competitors.reduce((sum, c) => sum + c.title.length, 0) / totalComp)
      : 0;

    const keywordGaps = analysis.missingFromTitle
      .filter(term => term.inCatalog && !NEGATIVE_CUE_REGEX.test(term.phrase))
      .slice(0, 10)
      .map(term => ({ phrase: term.phrase, count: term.count, sourceCount: term.sourceCount }));

    const recommendations = [];
    if (!totalComp) {
      recommendations.push('Link at least 1–5 similar competitor listings to unlock side-by-side comparison and Observed keyword gaps.');
    } else {
      if (!myProduct.dimensions && withDimensions > 0) {
        recommendations.push(`Add exact dimensions: ${withDimensions}/${totalComp} linked competitor${totalComp === 1 ? '' : 's'} show dimensions.`);
      }
      if (!myProduct.components && withComponents > 0) {
        recommendations.push(`Add exact piece/box count: ${withComponents}/${totalComp} linked competitor${totalComp === 1 ? '' : 's'} specify included components.`);
      }
      if (!myProduct.material && withMaterial > 0) {
        recommendations.push(`Add verified material: ${withMaterial}/${totalComp} linked competitor${totalComp === 1 ? '' : 's'} state material.`);
      }
      if (myProduct.bulletCount < 5) {
        recommendations.push(`Expand bullets to 5 Feature: benefit lines (currently ${myProduct.bulletCount}).`);
      }
      if (keywordGaps.length) {
        recommendations.push(`Add relevant missing Observed terms: ${keywordGaps.slice(0, 4).map(k => k.phrase).join(', ')}.`);
      }
      if (analysis.reviewObjections.length) {
        recommendations.push(`Address top competitor complaint (${analysis.reviewObjections[0].label}) with verified facts before publishing.`);
      }
      if (myProduct.titleLength < 60 && avgTitleLen >= 80) {
        recommendations.push(`Title is short (${myProduct.titleLength} chars vs ${avgTitleLen} competitor avg). Add verified Product Type + Feature + Material/Size.`);
      }
    }

    return {
      myProduct,
      competitors,
      specCoverage: { totalComp, withDimensions, withComponents, withMaterial, avgTitleLen },
      keywordGaps,
      brandsStripped: analysis.brandsStripped,
      bannedStripped: analysis.bannedStripped,
      reviewObjections: analysis.reviewObjections.slice(0, 5),
      recommendations
    };
  }

  function parseDailyCsv(csvText, defaultMarketplace = 'Both') {
    const lines = String(csvText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) return [];
    const splitLine = line => {
      const cells = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') { current += '"'; i += 1; }
          else inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
          cells.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
      cells.push(current.trim());
      return cells;
    };
    const headers = splitLine(lines[0]).map(h => h.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim());
    const findCol = patterns => headers.findIndex(h => patterns.some(p => h === p || h.includes(p)));
    const idx = {
      date: findCol(['date', 'day']),
      marketplace: findCol(['marketplace', 'channel', 'platform']),
      visits: findCol(['visits', 'sessions', 'page views', 'views', 'traffic']),
      clicks: findCol(['clicks']),
      orders: findCol(['orders', 'units ordered', 'units', 'qty']),
      returns: findCol(['returns', 'refunds', 'returned']),
      sales: findCol(['sales', 'revenue', 'gmv', 'ordered product sales']),
      adSpend: findCol(['ad spend', 'ads', 'spend', 'adspend']),
      notes: findCol(['notes', 'note', 'comment'])
    };
    const num = value => {
      const cleaned = String(value || '').replace(/[₹,%\s]/g, '');
      const parsed = Number(cleaned);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    };
    const rows = [];
    for (const line of lines.slice(1)) {
      const cells = splitLine(line);
      const rawDate = idx.date >= 0 ? cells[idx.date] : '';
      const isoMatch = String(rawDate || '').match(/(\d{4}-\d{2}-\d{2})/);
      const dmyMatch = String(rawDate || '').match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
      const date = isoMatch ? isoMatch[1]
        : dmyMatch ? `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`
        : '';
      if (!date) continue;
      const row = {
        date,
        marketplace: (idx.marketplace >= 0 && cells[idx.marketplace]) || defaultMarketplace,
        visits: idx.visits >= 0 ? num(cells[idx.visits]) : 0,
        clicks: idx.clicks >= 0 ? num(cells[idx.clicks]) : 0,
        orders: idx.orders >= 0 ? num(cells[idx.orders]) : 0,
        returns: idx.returns >= 0 ? num(cells[idx.returns]) : 0,
        sales: idx.sales >= 0 ? num(cells[idx.sales]) : 0,
        adSpend: idx.adSpend >= 0 ? num(cells[idx.adSpend]) : 0,
        notes: idx.notes >= 0 ? String(cells[idx.notes] || '').trim() : 'CSV import'
      };
      if (row.visits || row.orders || row.sales || row.clicks || row.returns) rows.push(row);
    }
    return rows;
  }

  window.WOODYZ_LOGIC = {
    calculateEconomics,
    validationForListing,
    stemToken,
    filterLinkedSources,
    extractCompetitorBrands,
    analyzeCompetitorCopy,
    generateListingDraft,
    compareWithCompetitors,
    suggestMarketplaceQueries,
    inferCaptureCategory,
    autoCategorizeCapture,
    parseDailyCsv
  };
})();
