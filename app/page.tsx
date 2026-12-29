import BloomController from "../components/BloomController";
import Story from "../components/Story";
import FlowerControls from "../components/FlowerControls";

export default function Home() {
  return (
    <>
      <div id="night"></div>
      <canvas id="dust"></canvas>
      <div id="rose"></div>
      <canvas id="garden" hidden></canvas>
      <header>
        <div id="logo">S ♡ K</div>
        <button id="back" hidden>
          ← Back
        </button>
        <div id="actions">
          <button id="sound">
            <i>
              <b></b>
              <b></b>
              <b></b>
              <b></b>
              <b></b>
            </i>
            <span>Sound off</span>
          </button>
          <button hidden id="readBtn">
            See all I love you
          </button>
        </div>
      </header>
      <div id="runway" hidden></div>
      <button hidden id="cue">
        Scroll for the quote<span aria-hidden="true">↓</span>
      </button>
      <Story />
      <FlowerControls />
      <audio src="/bloom.mp3" preload="auto" loop></audio>
      <BloomController />
    </>
  );
}
