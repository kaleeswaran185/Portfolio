// Pure CSS/SVG mockups that recreate project interfaces.
// Replace these with real screenshots later by dropping images into src/assets
// and rendering <img> inside the same aspect-ratio container.

const posterColors = ['#7a1f1f', '#1f3a5c', '#2d4a2d', '#5c4a1f', '#4a1f5c', '#1f5c5c'];

export function NetflixMockup() {
  return (
    <div className="pv-netflix">
      <div className="nf-phone">
        <div className="nf-status"><span>9:41</span><span>● ● ●</span></div>
        <div className="nf-top">
          <b>N</b><span>Home</span><span>TV Shows</span><span>My List</span>
        </div>
        <div className="nf-hero">
          <div className="nf-hero-title">STRANGER THINGS</div>
          <div className="nf-hero-btns"><i>▶ Play</i><i>＋ My List</i></div>
        </div>
        <div className="nf-row-label">Trending Now</div>
        <div className="nf-row">
          {posterColors.map((c, i) => (
            <div className="nf-poster" key={i} style={{ background: `linear-gradient(160deg, ${c}, #0d0d0d)` }}>
              <span>{['S','M','O','A','D','T'][i]}</span>
            </div>
          ))}
        </div>
        <div className="nf-row-label">Because You Watched</div>
        <div className="nf-row">
          {posterColors.slice().reverse().map((c, i) => (
            <div className="nf-poster" key={i} style={{ background: `linear-gradient(200deg, ${c}, #101010)` }}>
              <span>{['C','P','V','R','E','N'][i]}</span>
            </div>
          ))}
        </div>
        <div className="nf-nav">
          <span className="on">⌂</span><span>🔍</span><span>⬇</span><span>👤</span>
        </div>
      </div>
      <div className="nf-phone nf-phone-2">
        <div className="nf-status"><span>9:41</span><span>● ● ●</span></div>
        <div className="nf-search">
          <div className="nf-search-bar">🔍 Search titles, people…</div>
          <div className="nf-genres">{['Action','Comedy','Drama','Horror','Docs'].map(g => <span key={g}>{g}</span>)}</div>
          <div className="nf-results">
            {posterColors.map((c, i) => (
              <div className="nf-poster sm" key={i} style={{ background: `linear-gradient(150deg, ${c}, #0d0d0d)` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function GreenbiteMockup() {
  const greens = ['#2f5d3a', '#3e7c4f', '#6b8f4e', '#8aa653', '#4a7a44', '#7fa05a'];
  return (
    <div className="pv-greenbite">
      <div className="gb-window">
        <div className="gb-chrome"><i /><i /><i /><span>greenbite.com</span></div>
        <div className="gb-nav">
          <b>Green<span>Bite</span></b>
          <span>Shop</span><span>Categories</span><span>About</span>
          <i className="gb-cart">🛒 2</i>
        </div>
        <div className="gb-hero">
          <div className="gb-hero-text">
            <h4>Eat clean.<br />Live green.</h4>
            <p>Farm-fresh organic products delivered to your door.</p>
            <span className="gb-cta">Shop Now →</span>
          </div>
          <div className="gb-hero-img" />
        </div>
        <div className="gb-cats">
          {['Fruits','Vegetables','Grains','Dairy','Snacks'].map(c => <span key={c}>{c}</span>)}
        </div>
        <div className="gb-products">
          {greens.map((g, i) => (
            <div className="gb-card" key={i}>
              <div className="gb-card-img" style={{ background: `linear-gradient(140deg, ${g}, #14210f)` }}>
                <span>{['🥬','🍎','🌾','🥛','🥜','🍅'][i]}</span>
              </div>
              <div className="gb-card-info">
                <b>{['Spinach','Apples','Quinoa','Milk','Almonds','Tomatoes'][i]}</b>
                <span>₹{[40,90,160,70,220,30][i]}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RagMockup() {
  return (
    <div className="pv-rag">
      <div className="rag-window">
        <div className="rag-side">
          <b>MediDoc</b>
          <span className="on">Chat</span><span>Documents</span><span>Sources</span><span>Settings</span>
        </div>
        <div className="rag-main">
          <div className="rag-head">Medical Q&A — Offline</div>
          <div className="rag-msgs">
            <div className="rag-msg user">What are the symptoms of hypertension?</div>
            <div className="rag-msg bot">
              <p>Hypertension often shows <b>no symptoms</b> early on. When present, they may include headaches, dizziness, and blurred vision. Always consult a physician.</p>
              <span className="rag-src">📄 Davidson's Principles — Ch. 26</span>
            </div>
            <div className="rag-msg user">Explain the first-line treatment.</div>
            <div className="rag-msg bot typing"><i /><i /><i /></div>
          </div>
          <div className="rag-input">Ask about your medical textbook… <span>➤</span></div>
        </div>
      </div>
    </div>
  );
}

export function AiApplyMockup() {
  return (
    <div className="pv-aiapply">
      <div className="aa-window">
        <div className="aa-chrome"><i /><i /><i /><span>aiapply.com</span></div>
        <div className="aa-nav">
          <b>Ai<span>Apply</span></b>
          <span className="on">Home</span><span>Features</span><span>Reviews</span><span>Pricing</span>
          <i className="aa-cta">Get Started</i>
        </div>
        <div className="aa-hero">
          <div className="aa-hero-text">
            <h4>Crack Your Next<br />AI Interview</h4>
            <p>Practice with AI-driven mock interviews and smart feedback.</p>
            <span className="aa-btn">Start Practicing →</span>
          </div>
          <div className="aa-hero-card">
            <span className="aa-hc-label">Live Session</span>
            <div className="aa-hc-bars"><i style={{width:'70%'}}/><i style={{width:'45%'}}/><i style={{width:'85%'}}/></div>
            <span className="aa-hc-score">Confidence: 92%</span>
          </div>
        </div>
        <div className="aa-features">
          {[['🎯','Smart Questions'],['📊','Performance Analytics'],['🗣️','Voice Practice'],['📚','Role-based Prep']].map(([ic,t]) => (
            <div className="aa-feat" key={t}><span>{ic}</span><b>{t}</b></div>
          ))}
        </div>
        <div className="aa-reviews">
          <div className="aa-rev"><span>★★★★★</span><p>"Best prep platform I've used."</p><b>— Arjun, SDE-2</b></div>
          <div className="aa-rev"><span>★★★★★</span><p>"Landed my offer in 3 weeks."</p><b>— Priya, ML Engineer</b></div>
          <div className="aa-rev"><span>★★★★☆</span><p>"Clean, focused, effective."</p><b>— Karthik, Data Analyst</b></div>
        </div>
      </div>
    </div>
  );
}

export function ResearchMockup() {
  const pipes = [
    ['Intent Gate', '95.2%'],
    ['Hybrid Retrieval', 'FAISS · BM25 · RRF'],
    ['Claim Verify', '87.5%'],
    ['Confidence', 'ECE 0.057'],
  ];
  return (
    <div className="pv-research">
      <div className="rs-window">
        <div className="rs-top">
          <b>ResearchAssistant</b>
          <span className="rs-badge">Grounded · Multi-Source</span>
        </div>
        <div className="rs-body">
          <div className="rs-sources">
            <span className="on">Google Patents</span>
            <span className="on">Grok (xAI)</span>
            <span className="on">Literature</span>
            <span className="on">PDFs</span>
          </div>
          <div className="rs-pipeline">
            {pipes.map(([t, v], i) => (
              <div className="rs-stage" key={t}>
                <span className="rs-stage-num">{String(i + 1).padStart(2, '0')}</span>
                <b>{t}</b>
                <span className="rs-val">{v}</span>
              </div>
            ))}
          </div>
          <div className="rs-answer">
            <div className="rs-q">Query: "novel transformer architectures for drug discovery"</div>
            <div className="rs-a">
              <p>Found <b>14 verified claims</b> across <b>6 sources</b>. Confidence: <b>87.5%</b> agreement · conflict detected in 2 claims.</p>
              <div className="rs-conf"><i style={{ width: '87.5%' }} /><span>87.5%</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FraudMockup() {
  const bars = [72, 45, 88, 30, 64, 52];
  return (
    <div className="pv-fraud">
      <div className="fd-window">
        <div className="fd-top">
          <b>Risk Intelligence</b>
          <span className="fd-live">● Live</span>
        </div>
        <div className="fd-cards">
          <div className="fd-stat"><span>High Risk</span><b>18</b></div>
          <div className="fd-stat"><span>Pending</span><b>42</b></div>
          <div className="fd-stat"><span>Accuracy</span><b>94%</b></div>
        </div>
        <div className="fd-body">
          <div className="fd-chart">
            {bars.map((h, i) => (
              <div className="fd-bar" key={i} style={{ height: `${h}%` }}>
                <span>{h}</span>
              </div>
            ))}
          </div>
          <div className="fd-factors">
            <div className="fd-factor"><span>Velocity</span><div className="fd-track"><i style={{ width: '82%' }} /></div></div>
            <div className="fd-factor"><span>Geo</span><div className="fd-track"><i style={{ width: '61%' }} /></div></div>
            <div className="fd-factor"><span>Device</span><div className="fd-track"><i style={{ width: '44%' }} /></div></div>
            <div className="fd-factor"><span>Amount</span><div className="fd-track"><i style={{ width: '70%' }} /></div></div>
          </div>
        </div>
      </div>
    </div>
  );
}
