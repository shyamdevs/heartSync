export default function FlowerControls() {
  return (
    <>
      <aside hidden id="metrics">
        sentences
        <div>
          <strong>0</strong> / 22,186
        </div>
        languages
        <div>
          <strong>0</strong> / 117
        </div>
      </aside>
      <div hidden id="phases">
        <span>bud</span>
        <span>stem</span>
        <span>bloom</span>
        <span>quote</span>
      </div>
      <div id="gift" hidden>
        Here you go
      </div>
      <div id="end" hidden>
        <p>
          Love has no language,
          <br />
          yet every language knows how to express it.
        </p>
        <h3 lang="es">
          Kelly, de todas las formas de decir «te&nbsp;amo», mi favorita es
          hacerte sonreír.
        </h3>
        <button id="replay">Watch again</button>
      </div>

      <div id="guide" hidden>
        Tap or pinch to zoom · Drag to rotate
      </div>
      <div id="lens" hidden>
        <button id="plus" aria-label="Zoom in">
          +
        </button>
        <output id="level">1×</output>
        <button id="minus" aria-label="Zoom out">
          −
        </button>
        <button id="fit" aria-label="Show whole flower">
          Fit
        </button>
      </div>
      <div hidden id="reader" data-lenis-prevent="">
        <select aria-label="Choose a language" id="choose"></select>
        <div tabIndex={0} id="rows" aria-label="Love messages"></div>
        <footer>
          <output id="count"></output>Scroll to read every language
        </footer>
      </div>
    </>
  );
}
