;(function () {
  'use strict'

  // ============================================
  // REFERENSI ELEMEN — QUOTE
  // ============================================
  var getQuoteBtn = document.getElementById('getQuoteBtn')
  var quoteText = document.getElementById('quoteText')
  var quoteAuthor = document.getElementById('quoteAuthor')
  var quoteIndex = document.getElementById('quoteIndex')

  // ============================================
  // REFERENSI ELEMEN — MODAL RANGKUMAN
  // ============================================
  var openSummaryBtn = document.getElementById('openSummaryBtn')
  var summaryOverlay = document.getElementById('summaryOverlay')
  var summaryModal = summaryOverlay.querySelector('.modal')
  var closeSummaryXBtn = document.getElementById('closeSummaryXBtn')
  var closeSummaryOkBtn = document.getElementById('closeSummaryOkBtn')
  var clearSummaryBtn = document.getElementById('clearSummaryBtn')
  var summaryList = document.getElementById('summaryList')
  var summaryBadge = document.getElementById('summaryBadge')

  // ============================================
  // REFERENSI ELEMEN — TOAST
  // ============================================
  var resetToast = document.getElementById('resetToast')
  var toastMessage = document.getElementById('toastMessage')
  var toastTimer = null

  var fetchCount = 0
  var lastFocusedEl = null

  // Batas maksimal kutipan yang disimpan di rangkuman sebelum direset otomatis
  var SUMMARY_LIMIT = 5
  var summaryHistory = [] // menyimpan { content, author }

  // Kutipan cadangan — dipakai jika API sedang tidak dapat dihubungi,
  // supaya demo tetap berjalan tanpa koneksi/downtime eksternal.
  var FALLBACK_QUOTES = [
    {
      content: 'The only way to do great work is to love what you do.',
      author: 'Steve Jobs'
    },
    {
      content: 'Simplicity is the ultimate sophistication.',
      author: 'Leonardo da Vinci'
    },
    {
      content: "Code is like humor. When you have to explain it, it's bad.",
      author: 'Cory House'
    },
    {
      content: 'First, solve the problem. Then, write the code.',
      author: 'John Johnson'
    },
    {
      content: 'Make it work, make it right, make it fast.',
      author: 'Kent Beck'
    }
  ]

  // ============================================
  // STATE: LOADING
  // ============================================
  function setLoading (isLoading) {
    if (isLoading) {
      getQuoteBtn.classList.add('loading')
      getQuoteBtn.disabled = true
      getQuoteBtn.textContent = 'Loading...'
    } else {
      getQuoteBtn.classList.remove('loading')
      getQuoteBtn.disabled = false
      getQuoteBtn.textContent = 'Get Quote'
    }
  }

  // ============================================
  // TAMPILKAN KUTIPAN KE UI
  // ============================================
  function renderQuote (content, author) {
    fetchCount += 1
    quoteText.textContent = content
    quoteAuthor.textContent = author || 'Unknown'
    quoteIndex.textContent = String(fetchCount).padStart(2, '0') + ' / \u221E'

    addToSummary(content, author)
  }

  // ============================================
  // TOAST: TAMPILKAN NOTIFIKASI SEMENTARA
  // ============================================
  function showToast (message) {
    toastMessage.textContent = message
    resetToast.classList.add('is-visible')

    // reset timer jika toast sebelumnya masih berjalan
    if (toastTimer) {
      clearTimeout(toastTimer)
    }
    toastTimer = setTimeout(function () {
      resetToast.classList.remove('is-visible')
    }, 3200)
  }

  // ============================================
  // RANGKUMAN: TAMBAH KUTIPAN + AUTO-RESET
  // ============================================
  function addToSummary (content, author) {
    summaryHistory.push({ content: content, author: author || 'Unknown' })

    // Jika kutipan yang dirangkum sudah lebih dari batas (SUMMARY_LIMIT),
    // rangkuman otomatis direset dan pengguna diberi tahu lewat toast.
    if (summaryHistory.length > SUMMARY_LIMIT) {
      summaryHistory = []
      renderSummaryList()
      updateSummaryBadge()
      showToast(
        'Rangkuman otomatis direset setelah melewati ' +
          SUMMARY_LIMIT +
          ' kutipan.'
      )
      return
    }

    renderSummaryList()
    updateSummaryBadge()
  }

  // ============================================
  // RANGKUMAN: RENDER DAFTAR KE MODAL
  // ============================================
  function renderSummaryList () {
    summaryList.innerHTML = ''

    if (summaryHistory.length === 0) {
      var empty = document.createElement('li')
      empty.className = 'summary-empty'
      empty.textContent = 'Belum ada kutipan yang dirangkum.'
      summaryList.appendChild(empty)
      return
    }

    summaryHistory.forEach(function (item, i) {
      var li = document.createElement('li')

      var num = document.createElement('span')
      num.className = 's-num'
      num.textContent = String(i + 1).padStart(2, '0')

      var body = document.createElement('div')

      var q = document.createElement('p')
      q.className = 's-quote'
      q.textContent = '"' + item.content + '"'

      var a = document.createElement('p')
      a.className = 's-author'
      a.textContent = item.author

      body.appendChild(q)
      body.appendChild(a)

      li.appendChild(num)
      li.appendChild(body)
      summaryList.appendChild(li)
    })
  }

  // ============================================
  // RANGKUMAN: UPDATE ANGKA BADGE PADA TOMBOL
  // ============================================
  function updateSummaryBadge () {
    summaryBadge.textContent = String(summaryHistory.length)
  }

  // ============================================
  // MODAL RANGKUMAN: BUKA / TUTUP
  // ============================================
  function openSummaryModal () {
    lastFocusedEl = document.activeElement
    summaryOverlay.classList.add('is-open')
    summaryOverlay.setAttribute('aria-hidden', 'false')
    summaryModal.focus()
    document.addEventListener('keydown', handleSummaryKeydown)
  }

  function closeSummaryModal () {
    summaryOverlay.classList.remove('is-open')
    summaryOverlay.setAttribute('aria-hidden', 'true')
    document.removeEventListener('keydown', handleSummaryKeydown)
    if (lastFocusedEl) {
      lastFocusedEl.focus()
    }
  }

  function handleSummaryKeydown (e) {
    if (e.key === 'Escape') {
      closeSummaryModal()
    }
  }

  function handleSummaryOverlayClick (e) {
    if (e.target === summaryOverlay) {
      closeSummaryModal()
    }
  }

  function clearSummary () {
    summaryHistory = []
    renderSummaryList()
    updateSummaryBadge()
  }

  // ============================================
  // AMBIL KUTIPAN DARI API (dengan fallback lokal)
  // ============================================
  function getQuote () {
    setLoading(true)

    fetch('https://api.quotable.io/random')
      .then(function (response) {
        if (!response.ok) {
          throw new Error('Bad response: ' + response.status)
        }
        return response.json()
      })
      .then(function (data) {
        renderQuote(data.content, data.author)
        setLoading(false)
      })
      .catch(function (error) {
        console.error('Error fetching quote, using fallback:', error)
        var pick =
          FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)]
        renderQuote(pick.content, pick.author)
        setLoading(false)
      })
  }

  // ============================================
  // EVENT BINDING
  // ============================================
  getQuoteBtn.addEventListener('click', getQuote)

  openSummaryBtn.addEventListener('click', openSummaryModal)
  closeSummaryXBtn.addEventListener('click', closeSummaryModal)
  closeSummaryOkBtn.addEventListener('click', closeSummaryModal)
  clearSummaryBtn.addEventListener('click', clearSummary)
  summaryOverlay.addEventListener('click', handleSummaryOverlayClick)

  setLoading(false)
  renderSummaryList()
  updateSummaryBadge()
})()
