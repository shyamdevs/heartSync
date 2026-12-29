export default function Story() {
  return (
    <>
      <main>
        <section id="note">
          <small>For Kelly</small>
          <h1>
            I made you
            <br />a <em>small</em> thing.
          </h1>
          <p>
            <span>I’ve said “I love you” more times than I can count.</span>
            <span>This time, I grew you a flower out of those words.</span>
          </p>
          <button id="scroll">
            <span>↓</span>
            <div>
              Scroll down<strong>It’s waiting for you</strong>
            </div>
          </button>
        </section>
        <section className="story" id="thoughts">
          <small>A little dilemma</small>
          <h2>
            What do I give you from <em>this far away?</em>
          </h2>
          <ul>
            <li>
              <span>A handwritten letter?</span>
              <p>
                I’d spend half the page drawing little hearts around your name.
              </p>
            </li>
            <li>
              <span>A song?</span>
              <p>I found one. You’ll hear it in a minute.</p>
            </li>
            <li>
              <span>A bouquet?</span>
              <p>
                I’d want to be the one at your door, hiding it behind my back.
              </p>
            </li>
          </ul>
          <p className="answer">
            So I made you a flower that can travel the whole way to you.
          </p>
        </section>
        <section className="story" id="number">
          <small>It started with two words</small>
          <h2>
            <em>Te amo.</em>
          </h2>
          <div id="ways">
            <span>117</span> languages
          </div>
          <p>
            I started with Spanish, then added Hindi. I kept going until I had
            117 ways to say what I tell you all the time.
          </p>
          <p>
            Every petal, every leaf, even the stem is made of those words. When
            it blooms, come a little closer.
          </p>
          <small>22,186 messages · One flower · For Kelly</small>
        </section>
        <section id="seedPage">
          <h2>Hold this seed.</h2>
          <button id="seed" aria-label="Hold to grow your flower">
            <svg viewBox="-3 -3 106 106">
              <circle
                cx="50"
                cy="50"
                r="50"
                stroke="#ffe6d53d"
                strokeWidth=".45"
                fill="none"
              />
              <circle
                id="ring"
                cx="50"
                cy="50"
                r="50"
                stroke="#ffdfb5"
                strokeWidth=".94"
                fill="none"
              />
            </svg>
            <span id="egg"></span>
          </button>
          <p id="hint">Press and hold</p>
          <div id="sig">Yours, always</div>
        </section>
      </main>
    </>
  );
}
