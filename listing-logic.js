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

  window.WOODYZ_LOGIC = { calculateEconomics, validationForListing };
})();
