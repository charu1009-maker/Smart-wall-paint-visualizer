import { Component, signal, ViewChild, ElementRef, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { WalloraAssistantService } from './wallora-assistant.service';
import { WallDetectionService } from './wall-detection.service';
import { WalloraAssistant } from './wallora-assistant';
@Component({
  selector: 'app-paint-editor',
  standalone: true,
  imports: [WalloraAssistant],
  template: `
    <main class="editor-page">
      <header class="editor-header">
        <a class="brand" href="/">Wallora<span>.</span></a>
        <span class="editor-label">ROOM STUDIO / 01</span>
        <button class="back-btn" (click)="goHome()">← Back home</button>
      </header>

      <section class="editor-layout">
        <aside class="sidebar">
          <p class="eyebrow">YOUR CREATIVE SPACE</p>
          <h1>Make it<br /><em>yours.</em></h1>
          <p class="hint">Choose your favourite shade and preview it on your room walls.</p>

          <h2>01 — Choose a colour</h2>

          <div class="swatches">
            @for (shade of shades; track shade.name) {
              <button
                class="swatch-option"
                [class.active]="selectedShade() === shade.name"
                [style.background]="shade.hex"
                [title]="shade.name"
                [attr.aria-label]="shade.name"
                (click)="selectShade(shade.name)"
              ></button>
            }
          </div>

          <p class="selected-name">{{ selectedShade() }}</p>

          <label class="opacity-label" for="opacity">
            Paint intensity
            <span>{{ opacity() }}%</span>
          </label>

          <input
            id="opacity"
            type="range"
            min="10"
            max="100"
            [value]="opacity()"
            (input)="setOpacity($event)"
          />

          <div class="editor-note">
            <strong>03 — Manual Wall Selection</strong>

            <div class="surface-controls">
              <button
                class="brush-btn"
                [class.active]="surfaceMode() === 'wall'"
                (click)="setSurfaceMode('wall')"
              >
                Wall
              </button>

              <button
                class="brush-btn"
                [class.active]="surfaceMode() === 'ceiling'"
                [disabled]="!ceilingMask"
                (click)="setSurfaceMode('ceiling')"
              >
                Ceiling
              </button>
            </div>

            <p>Use the brush or polygon tool to refine the detected surface.</p>

            <div class="brush-controls">
              <button
                class="brush-btn"
                [class.active]="brushMode() === 'add'"
                [disabled]="!isDetected()"
                (click)="setBrushMode('add')"
              >
                Add wall
              </button>

              <button
                class="brush-btn"
                [class.active]="brushMode() === 'remove'"
                [disabled]="!isDetected()"
                (click)="setBrushMode('remove')"
              >
                Remove wall
              </button>
            </div>

            <label class="brush-size-label" for="brushSize">
              Brush size <span>{{ brushSize() }} px</span>
            </label>

            <input
              id="brushSize"
              type="range"
              min="8"
              max="100"
              step="2"
              [value]="brushSize()"
              [disabled]="!isDetected()"
              (input)="setBrushSize($event)"
            />

            <p class="brush-help">Select a tool, then drag over the room image.</p>

            <div class="polygon-controls">
              <strong>Polygon Selection</strong>

              <button
                class="brush-btn polygon-mode-btn"
                [class.active]="selectionMode() === 'polygon'"
                [disabled]="!isDetected() || showOriginal()"
                (click)="startPolygonSelection()"
              >
                {{ selectionMode() === 'polygon' ? 'Polygon Mode Active' : 'Polygon Mode' }}
              </button>

              @if (selectionMode() === 'polygon') {
                <p class="brush-help">
                  Click around the {{ surfaceMode() }} boundary. Points selected:
                  {{ polygonPointCount() }}
                </p>

                <div class="brush-controls">
                  <button
                    class="brush-btn"
                    [disabled]="polygonPointCount() === 0"
                    (click)="undoPolygonPoint()"
                  >
                    Undo Point
                  </button>

                  <button
                    class="brush-btn"
                    [disabled]="polygonPointCount() < 3"
                    (click)="applyPolygonSelection()"
                  >
                    Apply Selection
                  </button>

                  <button class="brush-btn" (click)="cancelPolygonSelection()">Cancel</button>
                </div>
              }
            </div>
          </div>

          <div class="editor-note ai-note">
            <strong>02 — AI Wall Detection</strong>
            <p>Wallora AI automatically analyses your room photo and identifies wall surfaces.</p>

            @if (isDetecting()) {
              <p class="status-message">AI is detecting your wall. Please wait...</p>
            }
            @if (isDetected()) {
              <p class="success-message">Wall detection completed!</p>
            }
            @if (detectionError()) {
              <p class="error-message">{{ detectionError() }}</p>
              <button class="retry-btn" (click)="retryDetection()">Try again ↗</button>
            }
          </div>
        </aside>

        <section class="canvas-area">
          <div class="canvas-toolbar">
            <div>
              <span class="toolbar-kicker">LIVE VISUALIZATION</span>
              <h2>Your room preview</h2>
            </div>

            <div class="toolbar-actions">
              @if (roomPhoto()) {
                <button class="compare-btn" [disabled]="!isDetected()" (click)="toggleComparison()">
                  {{ showOriginal() ? 'View Painted ↗' : 'View Original ↗' }}
                </button>
                <button
                  class="download-btn"
                  [disabled]="!isDetected()"
                  (click)="downloadPaintedImage()"
                >
                  ↓ Download
                </button>
                <button class="save-btn" [disabled]="!isDetected()" (click)="saveProject()">
                  ♡ Save Project
                </button>
              }
              <button (click)="resetPhoto()">↺ Reset</button>
            </div>
          </div>

          @if (roomPhoto()) {
            <div class="photo-frame">
              <div class="image-stage">
                <img
                  #roomImage
                  [src]="roomPhoto()"
                  alt="Uploaded room preview"
                  (load)="onRoomImageLoad(roomImage)"
                />

                <canvas
                  #paintCanvas
                  class="paint-canvas"
                  [class.hide-paint]="showOriginal()"
                  [class.paint-ready]="isDetected()"
                  [class.brush-active]="isDetected() && !showOriginal()"
                  (pointerdown)="startBrushStroke($event)"
                  (pointermove)="continueBrushStroke($event)"
                  (pointerup)="endBrushStroke($event)"
                  (pointercancel)="endBrushStroke($event)"
                ></canvas>

                @if (selectionMode() === 'polygon' && polygonPointCount() > 0) {
                  <svg class="polygon-overlay" viewBox="0 0 1000 1000" preserveAspectRatio="none">
                    <polyline
                      [attr.points]="polygonPreviewPoints()"
                      fill="rgba(197, 166, 110, 0.12)"
                      stroke="#e4cc98"
                      stroke-width="3"
                      stroke-dasharray="8 5"
                      stroke-linejoin="round"
                      stroke-linecap="round"
                    />
                    @for (point of polygonPreviewCircles(); track $index) {
                      <circle
                        [attr.cx]="point.x"
                        [attr.cy]="point.y"
                        r="5"
                        fill="#e4cc98"
                        stroke="#11150f"
                        stroke-width="2"
                      />
                    }
                  </svg>
                }
              </div>
            </div>
          } @else {
            <div class="empty-state">
              <span>✳</span>
              <p class="empty-kicker">WALLORA ROOM STUDIO</p>
              <h2>Your next beautiful space starts here.</h2>
              <p>Return home and upload a JPG or PNG room photo to begin your transformation.</p>
              <button (click)="goHome()">Upload a room photo ↗</button>
            </div>
          }

          <div class="canvas-caption">
            <span class="caption-dot"></span>
            AI-POWERED WALL DETECTION
            <span class="caption-divider">/</span>
            REAL-TIME COLOUR PREVIEW
          </div>
        </section>
      </section>

      <footer class="editor-footer">
        <span>WALLORA<span class="footer-dot">.</span></span>
        <span>YOUR SPACE, REIMAGINED.</span>
      </footer>
      @if (roomPhoto()) {
        <app-wallora-assistant></app-wallora-assistant>
      }
    </main>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
      color: #f1eee5;
      background: #090d0b;
      font-family: 'Segoe UI', Arial, sans-serif;
      --gold: #c5a66e;
      --gold-light: #e4cc98;
      --green: #899b80;
      --muted: #969b90;
      --line: rgba(255, 255, 255, 0.09);
    }
    * {
      box-sizing: border-box;
    }
    button {
      font: inherit;
    }

    .editor-page {
      min-height: 100vh;
      position: relative;
      overflow: hidden;
      background:
        radial-gradient(ellipse at 80% 15%, rgba(49, 76, 52, 0.24), transparent 38%),
        radial-gradient(ellipse at 5% 85%, rgba(37, 61, 44, 0.19), transparent 36%), #090d0b;
    }
    .editor-page::before {
      content: '';
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      opacity: 0.12;
      background-image: radial-gradient(#fff 0.5px, transparent 0.5px);
      background-size: 5px 5px;
    }
    .editor-header {
      height: 82px;
      padding: 0 6%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: relative;
      z-index: 2;
      background: rgba(10, 15, 12, 0.78);
      border-bottom: 1px solid var(--line);
      backdrop-filter: blur(24px);
    }
    .brand {
      color: #f5f1e8;
      text-decoration: none;
      font-family: Georgia, serif;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: -1px;
      transition: 0.3s ease;
    }
    .brand:hover {
      transform: translateY(-2px);
    }
    .brand span {
      color: var(--gold);
    }
    .editor-label {
      color: var(--gold);
      font-size: 9px;
      letter-spacing: 3px;
      font-weight: 600;
    }
    .back-btn,
    .canvas-toolbar button {
      color: #e8e3d7;
      background: rgba(255, 255, 255, 0.045);
      border: 1px solid rgba(197, 166, 110, 0.3);
      border-radius: 4px;
      padding: 11px 17px;
      cursor: pointer;
      font-size: 11px;
      transition: 0.3s ease;
    }
    .back-btn:hover,
    .canvas-toolbar button:hover:not(:disabled) {
      color: var(--gold-light);
      background: rgba(197, 166, 110, 0.1);
      border-color: var(--gold);
      box-shadow: 0 0 22px rgba(197, 166, 110, 0.15);
      transform: translateY(-2px);
    }
    .toolbar-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
    }
    .canvas-toolbar .compare-btn {
      color: var(--gold-light);
      background: rgba(197, 166, 110, 0.1);
      border-color: rgba(197, 166, 110, 0.45);
    }
    .canvas-toolbar .download-btn {
      color: #11150f;
      background: linear-gradient(120deg, #dfc995, #b18e56);
      border-color: var(--gold);
      font-weight: 700;
    }
    .canvas-toolbar .save-btn {
      color: var(--gold-light);
      background: rgba(137, 155, 128, 0.13);
      border-color: rgba(137, 155, 128, 0.55);
      font-weight: 600;
    }
    .canvas-toolbar button:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .editor-layout {
      display: grid;
      grid-template-columns: 325px minmax(0, 1fr);
      align-items: start;
      gap: 35px;
      padding: 42px 5%;
      max-width: 1700px;
      margin: auto;
      position: relative;
      z-index: 1;
    }
    .sidebar {
      min-width: 0;
      padding: 28px 24px;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 9px;
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.075), rgba(255, 255, 255, 0.018));
      box-shadow:
        0 20px 55px rgba(0, 0, 0, 0.3),
        inset 0 1px 0 rgba(255, 255, 255, 0.07);
      backdrop-filter: blur(22px);
      animation: panelReveal 0.8s ease both;
    }
    .eyebrow {
      margin: 0;
      color: var(--gold);
      font-size: 9px;
      letter-spacing: 2.5px;
      font-weight: 700;
    }
    h1 {
      margin: 21px 0 16px;
      color: #f5f0e5;
      font-family: Georgia, serif;
      font-size: 53px;
      font-weight: 400;
      line-height: 1.04;
      letter-spacing: -1.5px;
    }
    h1 em {
      color: var(--gold-light);
      font-weight: 400;
    }
    .hint {
      margin: 0;
      color: #a4a99e;
      font-size: 12px;
      line-height: 1.9;
    }
    .sidebar h2 {
      margin: 34px 0 0;
      color: #e9e5da;
      font-size: 12px;
      font-weight: 600;
    }
    .swatches {
      display: flex;
      flex-wrap: wrap;
      gap: 13px;
      margin: 20px 0 12px;
    }
    .swatch-option {
      width: 43px;
      height: 43px;
      padding: 0;
      border: 3px solid #111711;
      outline: 1px solid rgba(255, 255, 255, 0.13);
      border-radius: 50%;
      cursor: pointer;
      transition:
        transform 0.3s ease,
        box-shadow 0.3s ease;
    }
    .swatch-option:hover {
      transform: translateY(-4px) scale(1.08);
      box-shadow: 0 7px 18px rgba(0, 0, 0, 0.5);
    }
    .swatch-option.active {
      outline: 2px solid var(--gold);
      box-shadow:
        0 0 0 4px rgba(197, 166, 110, 0.15),
        0 0 23px rgba(197, 166, 110, 0.3);
      transform: scale(1.06);
    }
    .selected-name {
      margin: 14px 0 0;
      color: var(--gold-light);
      font-family: Georgia, serif;
      font-size: 15px;
    }
    .opacity-label,
    .brush-size-label {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-top: 22px;
      color: #d7d4ca;
      font-size: 11px;
    }
    .opacity-label span,
    .brush-size-label span {
      color: var(--gold-light);
      font-weight: 600;
    }
    input[type='range'] {
      width: 100%;
      height: 5px;
      display: block;
      margin-top: 15px;
      appearance: none;
      background: linear-gradient(90deg, #c5a66e, #53624f);
      border-radius: 10px;
      cursor: pointer;
      outline: none;
    }
    input[type='range']::-webkit-slider-thumb {
      appearance: none;
      width: 16px;
      height: 16px;
      border: 3px solid #111711;
      border-radius: 50%;
      background: var(--gold-light);
      box-shadow:
        0 0 0 1px var(--gold),
        0 0 12px rgba(197, 166, 110, 0.5);
    }
    input[type='range']:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
    .editor-note {
      margin-top: 27px;
      padding: 17px;
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.065), rgba(255, 255, 255, 0.018));
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-left: 2px solid rgba(197, 166, 110, 0.75);
      border-radius: 5px;
      font-size: 12px;
      line-height: 1.7;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
    }
    .editor-note strong {
      display: block;
      color: #eee9dc;
      font-size: 11px;
      font-weight: 600;
    }
    .editor-note p {
      margin: 11px 0;
      color: #a0a69b;
    }
    .surface-controls,
    .brush-controls {
      display: flex;
      gap: 8px;
      margin: 13px 0;
    }
    .brush-btn {
      flex: 1;
      min-height: 36px;
      padding: 8px;
      color: #c6c9bf;
      background: rgba(255, 255, 255, 0.045);
      border: 1px solid rgba(255, 255, 255, 0.13);
      border-radius: 3px;
      cursor: pointer;
      font-size: 10px;
      transition: 0.3s ease;
    }
    .brush-btn:hover:not(:disabled) {
      color: var(--gold-light);
      border-color: rgba(197, 166, 110, 0.7);
      background: rgba(197, 166, 110, 0.1);
    }
    .brush-btn.active {
      color: #11150f;
      background: linear-gradient(120deg, #dfc995, #b18e56);
      border-color: var(--gold);
      font-weight: 700;
      box-shadow: 0 4px 15px rgba(197, 166, 110, 0.18);
    }
    .brush-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
    .brush-help {
      margin: 9px 0 0 !important;
      color: #858d81 !important;
      font-size: 10px;
    }
    .polygon-controls {
      margin-top: 17px;
      padding-top: 14px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }
    .polygon-mode-btn {
      width: 100%;
      margin-top: 10px;
    }
    .ai-note {
      border-left-color: var(--green);
    }
    .status-message {
      color: #dfbb71 !important;
      font-weight: 600;
    }
    .success-message {
      color: #a6ce9c !important;
      font-weight: 600;
    }
    .error-message {
      color: #ef8d82 !important;
      font-weight: 600;
    }
    .retry-btn {
      margin-top: 8px;
      padding: 9px 14px;
      color: #11150f;
      background: linear-gradient(120deg, #dfc995, #b18e56);
      border: 0;
      border-radius: 3px;
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
    }
    .canvas-area {
      min-width: 0;
      animation: panelReveal 1s 0.12s ease both;
    }
    .canvas-toolbar {
      min-height: 55px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 15px;
      margin-bottom: 17px;
    }
    .canvas-toolbar > div:first-child {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .toolbar-kicker {
      color: var(--gold);
      font-size: 8px;
      letter-spacing: 2.5px;
      font-weight: 700;
    }
    .canvas-toolbar h2 {
      margin: 0;
      color: #eee9df;
      font-family: Georgia, serif;
      font-size: 21px;
      font-weight: 400;
      text-transform: capitalize;
    }
    .photo-frame {
      min-height: 300px;
      padding: 10px;
      position: relative;
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.025));
      border: 1px solid rgba(197, 166, 110, 0.35);
      border-radius: 7px;
      box-shadow:
        0 22px 70px rgba(0, 0, 0, 0.6),
        0 0 35px rgba(197, 166, 110, 0.07);
      backdrop-filter: blur(15px);
    }
    .image-stage {
      position: relative;
      isolation: isolate;
      width: 100%;
      line-height: 0;
      overflow: hidden;
      border-radius: 3px;
      background: #171d18;
    }
    .image-stage img {
      display: block;
      width: 100%;
      height: auto;
    }
    .paint-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      mix-blend-mode: normal;
      transition: opacity 0.25s ease;
    }
    .paint-canvas.hide-paint {
      visibility: hidden;
      opacity: 0;
      pointer-events: none;
    }
    .paint-canvas.brush-active {
      pointer-events: auto;
      touch-action: none;
      cursor: crosshair;
    }
    .polygon-overlay {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 5;
      pointer-events: none;
      overflow: visible;
    }
    .canvas-caption {
      display: flex;
      align-items: center;
      gap: 9px;
      margin-top: 17px;
      color: #92998d;
      font-size: 9px;
      letter-spacing: 1.4px;
    }
    .caption-dot {
      width: 6px;
      height: 6px;
      flex: 0 0 6px;
      border-radius: 50%;
      background: #9bb18b;
      box-shadow: 0 0 10px #9bb18b;
    }
    .caption-divider {
      color: var(--gold);
    }
    .empty-state {
      min-height: 430px;
      padding: 30px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      background: rgba(255, 255, 255, 0.035);
      border: 1px dashed rgba(197, 166, 110, 0.45);
      border-radius: 8px;
    }
    .empty-state > span {
      width: 65px;
      height: 65px;
      display: grid;
      place-items: center;
      color: var(--gold-light);
      background: rgba(197, 166, 110, 0.1);
      border: 1px solid rgba(197, 166, 110, 0.4);
      border-radius: 50%;
      font-size: 29px;
    }
    .empty-kicker {
      margin: 22px 0 0 !important;
      color: var(--gold) !important;
      font-size: 9px !important;
      letter-spacing: 2px;
    }
    .empty-state h2 {
      margin: 12px 0 8px;
      color: #f1eee5;
      font-family: Georgia, serif;
      font-size: 30px;
      font-weight: 400;
    }
    .empty-state p {
      max-width: 390px;
      color: #9ba195;
      font-size: 12px;
      line-height: 1.8;
    }
    .empty-state button {
      margin-top: 15px;
      padding: 13px 21px;
      color: #11150f;
      background: linear-gradient(120deg, #dfc995, #b18e56);
      border: 0;
      border-radius: 3px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }
    .editor-footer {
      min-height: 65px;
      padding: 0 6%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 15px;
      position: relative;
      z-index: 1;
      border-top: 1px solid var(--line);
      color: #858c80;
      font-size: 9px;
      letter-spacing: 1.8px;
    }
    .editor-footer > span:first-child {
      color: #e8e3d7;
      font-family: Georgia, serif;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0;
    }
    .footer-dot {
      color: var(--gold);
    }
    @keyframes panelReveal {
      from {
        opacity: 0;
        transform: translateY(18px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    @media (max-width: 1000px) {
      .editor-layout {
        grid-template-columns: 285px minmax(0, 1fr);
        gap: 22px;
        padding-inline: 3%;
      }
      .sidebar {
        padding: 23px 18px;
      }
      h1 {
        font-size: 45px;
      }
    }
    @media (max-width: 760px) {
      .editor-header {
        height: 72px;
        padding-inline: 5%;
      }
      .editor-label {
        display: none;
      }
      .editor-layout {
        grid-template-columns: 1fr;
        gap: 27px;
        padding: 25px 5%;
      }
      .sidebar {
        padding: 23px;
      }
      h1 {
        font-size: 43px;
      }
      .canvas-area {
        width: 100%;
      }
      .photo-frame {
        padding: 7px;
      }
      .editor-footer {
        padding-inline: 5%;
      }
    }
    @media (max-width: 480px) {
      .editor-header {
        height: 66px;
      }
      .brand {
        font-size: 23px;
      }
      .back-btn {
        padding: 9px 11px;
        font-size: 10px;
      }
      .editor-layout {
        padding: 20px 4%;
      }
      .sidebar {
        padding: 19px;
      }
      .swatches {
        gap: 12px;
      }
      .swatch-option {
        width: 39px;
        height: 39px;
      }
      .canvas-toolbar {
        align-items: flex-start;
        flex-direction: column;
      }
      .toolbar-actions {
        width: 100%;
        justify-content: flex-start;
        flex-wrap: wrap;
      }
      .canvas-toolbar button {
        padding: 10px 12px;
        font-size: 10px;
      }
      .canvas-toolbar h2 {
        font-size: 18px;
      }
      .canvas-caption {
        flex-wrap: wrap;
        font-size: 8px;
        letter-spacing: 1px;
      }
      .empty-state {
        min-height: 330px;
      }
      .empty-state h2 {
        font-size: 25px;
      }
      .editor-footer {
        font-size: 8px;
        letter-spacing: 1px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      *,
      *::before,
      *::after {
        animation-duration: 0.01ms !important;
        transition-duration: 0.01ms !important;
      }
    }
  `,
})
export class PaintEditor {
  @ViewChild('paintCanvas')
  protected paintCanvas!: ElementRef<HTMLCanvasElement>;

  protected readonly shades = [
    { name: 'Forest Green', hex: '#356B45' },
    { name: 'Sage Green', hex: '#A3B18A' },
    { name: 'Olive Green', hex: '#808000' },
    { name: 'Mint Green', hex: '#98D8C8' },
    { name: 'Royal Blue', hex: '#285A91' },
    { name: 'Sky Blue', hex: '#87CEEB' },
    { name: 'Navy Blue', hex: '#1B2A49' },
    { name: 'Powder Blue', hex: '#B0CDEB' },
    { name: 'Ivory White', hex: '#F5F0E1' },
    { name: 'Cream Beige', hex: '#E8DCC8' },
    { name: 'Warm Beige', hex: '#C8AD8D' },
    { name: 'Charcoal Grey', hex: '#454545' },
    { name: 'Silver Grey', hex: '#BFC3C7' },
    { name: 'Greige', hex: '#B8AA98' },
    { name: 'Deep Terracotta', hex: '#A94F35' },
    { name: 'Peach', hex: '#FFCBA4' },
    { name: 'Mustard Yellow', hex: '#B58A16' },
    { name: 'Soft Yellow', hex: '#F4E3A1' },
    { name: 'Rose Pink', hex: '#D98C9A' },
    { name: 'Blush Pink', hex: '#F2C6C2' },
    { name: 'Plum Purple', hex: '#704078' },
    { name: 'Lavender', hex: '#C4B5D8' },
    { name: 'Midnight Black', hex: '#252525' },
    { name: 'Chocolate Brown', hex: '#654321' },
    { name: 'Burgundy', hex: '#800020' },
    { name: 'Teal', hex: '#008080' },
  ];

  protected readonly selectedShade = signal('Forest Green');
  protected readonly opacity = signal(70);
  protected readonly brushMode = signal<'add' | 'remove'>('add');
  protected readonly surfaceMode = signal<'wall' | 'ceiling'>('wall');
  protected readonly brushSize = signal(28);
  protected readonly showOriginal = signal(false);
  protected readonly roomPhoto = signal<string | null>(sessionStorage.getItem('walloraRoomPhoto'));
  protected readonly isDetecting = signal(false);
  protected readonly isDetected = signal(false);
  protected readonly detectionError = signal('');
  protected readonly selectionMode = signal<'brush' | 'polygon'>('brush');
  protected readonly polygonPointCount = signal(0);

  private polygonPoints: Array<{ x: number; y: number }> = [];
  private wallMask: ImageData | null = null;
  private ceilingMask: ImageData | null = null;

  private polygonLayers: Array<{
    surface: 'wall' | 'ceiling';
    mask: ImageData;
    shade: string;
    opacity: number;
  }> = [];

  private wallBaseShade = '#356B45';
  private wallBaseOpacity = 70;
  private ceilingBaseShade = '#356B45';
  private ceilingBaseOpacity = 70;

  private detectionRequest = 0;
  private isDrawing = false;
  private lastBrushPoint: { x: number; y: number } | null = null;

  constructor(
    private wallDetection: WallDetectionService,
    private assistantService: WalloraAssistantService,
    destroyRef: DestroyRef,
  ) {
    this.assistantService.applyShade$.pipe(takeUntilDestroyed(destroyRef)).subscribe((shade) => {
      const availableShade = this.shades.find(
        (item) => item.name === shade.name && item.hex === shade.hex,
      );

      if (!availableShade) return;

      this.cancelPolygonSelection();
      this.selectShade(availableShade.name);
    });

    // Automatically switch Wall / Ceiling when the assistant requests it.
    this.assistantService.surfaceMode$.pipe(takeUntilDestroyed(destroyRef)).subscribe((mode) => {
      if (mode === 'ceiling' && !this.ceilingMask) {
        alert('Ceiling detection is not available for this room.');
        return;
      }

      this.setSurfaceMode(mode);
    });
  }

  protected selectedShadeHex(): string {
    return this.shades.find((shade) => shade.name === this.selectedShade())?.hex ?? '#356B45';
  }

  protected selectShade(name: string): void {
    this.selectedShade.set(name);

    if (this.selectionMode() !== 'polygon') {
      if (this.surfaceMode() === 'wall') {
        this.wallBaseShade = this.selectedShadeHex();
      } else {
        this.ceilingBaseShade = this.selectedShadeHex();
      }
    }

    this.applyPaint();
  }

  protected setOpacity(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.opacity.set(value);

    if (this.selectionMode() !== 'polygon') {
      if (this.surfaceMode() === 'wall') {
        this.wallBaseOpacity = value;
      } else {
        this.ceilingBaseOpacity = value;
      }
    }

    this.applyPaint();
  }

  protected setBrushMode(mode: 'add' | 'remove'): void {
    this.brushMode.set(mode);
    this.lastBrushPoint = null;
  }

  protected setSurfaceMode(mode: 'wall' | 'ceiling'): void {
    if (mode === 'ceiling' && !this.ceilingMask) {
      alert('Ceiling detection is not available for this room.');
      return;
    }

    this.surfaceMode.set(mode);
    this.lastBrushPoint = null;
    this.cancelPolygonSelection();

    if (mode === 'wall') {
      this.selectedShade.set(
        this.shades.find((shade) => shade.hex === this.wallBaseShade)?.name ?? 'Forest Green',
      );
      this.opacity.set(this.wallBaseOpacity);
    } else {
      this.selectedShade.set(
        this.shades.find((shade) => shade.hex === this.ceilingBaseShade)?.name ?? 'Forest Green',
      );
      this.opacity.set(this.ceilingBaseOpacity);
    }

    this.applyPaint();
  }

  protected setBrushSize(event: Event): void {
    this.brushSize.set(Number((event.target as HTMLInputElement).value));
  }

  protected startPolygonSelection(): void {
    if (!this.isDetected() || this.showOriginal()) return;

    const mask = this.getActiveMask();

    if (!mask) {
      alert('The selected surface mask is not available.');
      return;
    }

    this.isDrawing = false;
    this.lastBrushPoint = null;
    this.polygonPoints = [];
    this.polygonPointCount.set(0);
    this.selectionMode.set('polygon');
  }

  private addPolygonPoint(event: PointerEvent): void {
    const mask = this.getActiveMask();

    if (!mask || !this.paintCanvas) return;

    const bounds = this.paintCanvas.nativeElement.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    const x = Math.max(
      0,
      Math.min(mask.width - 1, ((event.clientX - bounds.left) / bounds.width) * mask.width),
    );
    const y = Math.max(
      0,
      Math.min(mask.height - 1, ((event.clientY - bounds.top) / bounds.height) * mask.height),
    );

    this.polygonPoints.push({ x, y });
    this.polygonPointCount.set(this.polygonPoints.length);
  }

  protected polygonPreviewPoints(): string {
    const mask = this.getActiveMask();
    if (!mask || !this.polygonPoints.length) return '';

    return this.polygonPoints
      .map((point) => `${(point.x / mask.width) * 1000},${(point.y / mask.height) * 1000}`)
      .join(' ');
  }

  protected polygonPreviewCircles(): Array<{ x: number; y: number }> {
    const mask = this.getActiveMask();
    if (!mask) return [];

    return this.polygonPoints.map((point) => ({
      x: (point.x / mask.width) * 1000,
      y: (point.y / mask.height) * 1000,
    }));
  }

  protected undoPolygonPoint(): void {
    if (!this.polygonPoints.length) return;
    this.polygonPoints.pop();
    this.polygonPointCount.set(this.polygonPoints.length);
  }

  protected applyPolygonSelection(): void {
    const activeMask = this.getActiveMask();

    if (!activeMask || this.polygonPoints.length < 3) {
      alert('Please select at least 3 points around the surface.');
      return;
    }

    const polygonCanvas = document.createElement('canvas');
    polygonCanvas.width = activeMask.width;
    polygonCanvas.height = activeMask.height;

    const context = polygonCanvas.getContext('2d', { willReadFrequently: true });

    if (!context) {
      alert('Unable to apply polygon selection.');
      return;
    }

    context.beginPath();
    context.moveTo(this.polygonPoints[0].x, this.polygonPoints[0].y);

    for (let i = 1; i < this.polygonPoints.length; i++) {
      context.lineTo(this.polygonPoints[i].x, this.polygonPoints[i].y);
    }

    context.closePath();
    context.fillStyle = '#ffffff';
    context.fill();

    const polygonImage = context.getImageData(0, 0, activeMask.width, activeMask.height);

    if (this.brushMode() === 'add') {
      const layerMask = context.createImageData(activeMask.width, activeMask.height);

      for (let i = 0; i < polygonImage.data.length; i += 4) {
        const polygonCoverage = polygonImage.data[i + 3];
        const surfaceCoverage = activeMask.data[i];
        const coverage = Math.round((polygonCoverage * surfaceCoverage) / 255);

        layerMask.data[i] = 255;
        layerMask.data[i + 1] = 255;
        layerMask.data[i + 2] = 255;
        layerMask.data[i + 3] = coverage;
      }

      this.polygonLayers.push({
        surface: this.surfaceMode(),
        mask: layerMask,
        shade: this.selectedShadeHex(),
        opacity: this.opacity(),
      });
    } else {
      for (let i = 0; i < polygonImage.data.length; i += 4) {
        if (polygonImage.data[i + 3] > 0) {
          activeMask.data[i] = 0;
          activeMask.data[i + 1] = 0;
          activeMask.data[i + 2] = 0;
          activeMask.data[i + 3] = 255;

          for (const layer of this.polygonLayers) {
            if (layer.surface === this.surfaceMode()) {
              layer.mask.data[i + 3] = 0;
            }
          }
        }
      }
    }

    this.cancelPolygonSelection();
    this.applyPaint();
  }

  protected cancelPolygonSelection(): void {
    this.polygonPoints = [];
    this.polygonPointCount.set(0);
    this.selectionMode.set('brush');
  }

  private getActiveMask(): ImageData | null {
    return this.surfaceMode() === 'wall' ? this.wallMask : this.ceilingMask;
  }

  protected toggleComparison(): void {
    if (!this.isDetected()) return;

    this.showOriginal.update((value) => !value);
    this.isDrawing = false;
    this.lastBrushPoint = null;

    if (this.showOriginal()) this.cancelPolygonSelection();
  }

  protected downloadPaintedImage(): void {
    if (!this.isDetected() || !this.paintCanvas) return;

    try {
      const link = document.createElement('a');
      link.download = 'wallora-painted-room.png';
      link.href = this.paintCanvas.nativeElement.toDataURL('image/png');
      link.click();
    } catch (error) {
      console.error('Image download failed:', error);
      alert('Unable to download the image. Please try again.');
    }
  }

  protected saveProject(): void {
    if (!this.isDetected() || !this.paintCanvas || !this.roomPhoto()) return;

    try {
      const canvas = this.paintCanvas.nativeElement;

      const project = {
        id: Date.now(),
        name: `Wallora Design ${new Date().toLocaleDateString()}`,
        originalImage: this.roomPhoto(),
        paintedImage: canvas.toDataURL('image/png'),
        shade: this.selectedShade(),
        opacity: this.opacity(),
        savedAt: new Date().toLocaleString(),
      };

      const request = indexedDB.open('WalloraProjectsDB', 1);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction('projects', 'readwrite');
        transaction.objectStore('projects').put(project);

        transaction.oncomplete = () => {
          alert('Your Wallora project has been saved successfully!');
          db.close();
        };

        transaction.onerror = () => {
          console.error('Project save transaction failed:', transaction.error);
          alert('Unable to save project. Please try again.');
          db.close();
        };
      };

      request.onerror = () => {
        console.error('Project storage could not be opened:', request.error);
        alert('Unable to open project storage. Please try again.');
      };
    } catch (error) {
      console.error('Project save failed:', error);
      alert('Unable to save this project. Please try again.');
    }
  }

  protected async onRoomImageLoad(image: HTMLImageElement): Promise<void> {
    if (!image.complete || !image.naturalWidth) return;

    const requestId = ++this.detectionRequest;

    this.showOriginal.set(false);
    this.isDetecting.set(true);
    this.isDetected.set(false);
    this.detectionError.set('');

    this.wallMask = null;
    this.ceilingMask = null;
    this.polygonLayers = [];

    this.wallBaseShade = '#356B45';
    this.wallBaseOpacity = 70;
    this.ceilingBaseShade = '#356B45';
    this.ceilingBaseOpacity = 70;

    this.selectedShade.set('Forest Green');
    this.opacity.set(70);

    this.surfaceMode.set('wall');
    this.isDrawing = false;
    this.lastBrushPoint = null;
    this.cancelPolygonSelection();

    try {
      const surfaces = await this.wallDetection.detectSurfaces(image);

      if (requestId !== this.detectionRequest) return;

      this.wallMask = surfaces.wall;
      this.ceilingMask = surfaces.ceiling;

      const canvas = this.paintCanvas.nativeElement;
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;

      this.applyPaint();
      this.isDetected.set(true);
    } catch (error) {
      console.error('Wall detection error:', error);

      if (requestId === this.detectionRequest) {
        this.detectionError.set(
          error instanceof Error
            ? error.message
            : 'Wall detection failed. Please try another room photo.',
        );
      }
    } finally {
      if (requestId === this.detectionRequest) {
        this.isDetecting.set(false);
      }
    }
  }

  protected startBrushStroke(event: PointerEvent): void {
    const mask = this.getActiveMask();

    if (!this.isDetected() || !mask || event.button !== 0 || this.showOriginal()) return;

    if (this.selectionMode() === 'polygon') {
      event.preventDefault();
      this.addPolygonPoint(event);
      return;
    }

    event.preventDefault();
    this.isDrawing = true;
    this.lastBrushPoint = null;

    const canvas = this.paintCanvas.nativeElement;
    canvas.setPointerCapture(event.pointerId);
    this.paintAtPointer(event);
  }

  protected continueBrushStroke(event: PointerEvent): void {
    if (this.selectionMode() === 'polygon' || !this.isDrawing || this.showOriginal()) return;

    event.preventDefault();
    this.paintAtPointer(event);
  }

  protected endBrushStroke(event: PointerEvent): void {
    if (!this.isDrawing) return;

    this.isDrawing = false;
    this.lastBrushPoint = null;

    const canvas = this.paintCanvas.nativeElement;

    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    this.applyPaint();
  }

  private paintAtPointer(event: PointerEvent): void {
    const mask = this.getActiveMask();
    if (!mask) return;

    const canvas = this.paintCanvas.nativeElement;
    const bounds = canvas.getBoundingClientRect();

    if (!bounds.width || !bounds.height) return;

    const centerX = Math.max(
      0,
      Math.min(mask.width - 1, ((event.clientX - bounds.left) / bounds.width) * mask.width),
    );
    const centerY = Math.max(
      0,
      Math.min(mask.height - 1, ((event.clientY - bounds.top) / bounds.height) * mask.height),
    );

    const radiusX = Math.max(1, (this.brushSize() / 2) * (mask.width / bounds.width));
    const radiusY = Math.max(1, (this.brushSize() / 2) * (mask.height / bounds.height));

    const previous = this.lastBrushPoint;

    if (!previous) {
      this.drawBrushCircle(mask, centerX, centerY, radiusX, radiusY);
    } else {
      const dx = centerX - previous.x;
      const dy = centerY - previous.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const spacing = Math.max(1, Math.min(radiusX, radiusY) * 0.3);
      const steps = Math.max(1, Math.ceil(distance / spacing));

      for (let i = 1; i <= steps; i++) {
        const progress = i / steps;

        this.drawBrushCircle(
          mask,
          previous.x + dx * progress,
          previous.y + dy * progress,
          radiusX,
          radiusY,
        );
      }
    }

    this.lastBrushPoint = { x: centerX, y: centerY };
    this.applyPaint();
  }

  private drawBrushCircle(
    mask: ImageData,
    centerX: number,
    centerY: number,
    radiusX: number,
    radiusY: number,
  ): void {
    const left = Math.max(0, Math.floor(centerX - radiusX));
    const right = Math.min(mask.width - 1, Math.ceil(centerX + radiusX));
    const top = Math.max(0, Math.floor(centerY - radiusY));
    const bottom = Math.min(mask.height - 1, Math.ceil(centerY + radiusY));

    const value = this.brushMode() === 'add' ? 255 : 0;

    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const dx = (x - centerX) / radiusX;
        const dy = (y - centerY) / radiusY;

        if (dx * dx + dy * dy <= 1) {
          const index = (y * mask.width + x) * 4;

          mask.data[index] = value;
          mask.data[index + 1] = value;
          mask.data[index + 2] = value;
          mask.data[index + 3] = 255;
        }
      }
    }
  }

  protected applyPaint(): void {
    if (!this.wallMask || !this.paintCanvas) return;

    const canvas = this.paintCanvas.nativeElement;
    const context = canvas.getContext('2d', { willReadFrequently: true });

    if (!context) return;

    const image = document.querySelector('.image-stage img') as HTMLImageElement | null;

    if (!image || !image.complete || !image.naturalWidth) return;

    const width = canvas.width;
    const height = canvas.height;

    const sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = width;
    sourceCanvas.height = height;

    const sourceContext = sourceCanvas.getContext('2d', { willReadFrequently: true });

    if (!sourceContext) return;

    sourceContext.drawImage(image, 0, 0, width, height);

    const original = sourceContext.getImageData(0, 0, width, height);
    const output = context.createImageData(width, height);

    const wall = this.wallMask;
    const ceiling = this.ceilingMask;

    const getMaskValue = (mask: ImageData, x: number, y: number): number => {
      const maskX = Math.min(mask.width - 1, Math.floor((x * mask.width) / width));
      const maskY = Math.min(mask.height - 1, Math.floor((y * mask.height) / height));
      return mask.data[(maskY * mask.width + maskX) * 4];
    };

    const blend = (
      sourceRed: number,
      sourceGreen: number,
      sourceBlue: number,
      shade: string,
      alpha: number,
    ): [number, number, number] => {
      const red = parseInt(shade.slice(1, 3), 16);
      const green = parseInt(shade.slice(3, 5), 16);
      const blue = parseInt(shade.slice(5, 7), 16);

      const intensity = Math.max(0, Math.min(1, alpha));
      const luminance = 0.2126 * sourceRed + 0.7152 * sourceGreen + 0.0722 * sourceBlue;
      const lightingFactor = 0.72 + (luminance / 255) * 0.28;

      const paintRed = Math.min(255, red * lightingFactor);
      const paintGreen = Math.min(255, green * lightingFactor);
      const paintBlue = Math.min(255, blue * lightingFactor);

      return [
        Math.round(sourceRed + (paintRed - sourceRed) * intensity),
        Math.round(sourceGreen + (paintGreen - sourceGreen) * intensity),
        Math.round(sourceBlue + (paintBlue - sourceBlue) * intensity),
      ];
    };

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const index = (y * width + x) * 4;

        let currentRed = original.data[index];
        let currentGreen = original.data[index + 1];
        let currentBlue = original.data[index + 2];

        // WALL PAINT - wall mask only
        const wallValue = getMaskValue(wall, x, y);

        if (wallValue > 20) {
          const [r, g, b] = blend(
            currentRed,
            currentGreen,
            currentBlue,
            this.wallBaseShade,
            (wallValue / 255) * (this.wallBaseOpacity / 100),
          );

          currentRed = r;
          currentGreen = g;
          currentBlue = b;
        }

        // CEILING PAINT - ceiling mask only
        if (ceiling) {
          const ceilingValue = getMaskValue(ceiling, x, y);

          if (ceilingValue > 20) {
            const [r, g, b] = blend(
              currentRed,
              currentGreen,
              currentBlue,
              this.ceilingBaseShade,
              (ceilingValue / 255) * (this.ceilingBaseOpacity / 100),
            );

            currentRed = r;
            currentGreen = g;
            currentBlue = b;
          }
        }

        // POLYGON PAINT LAYERS
        for (const layer of this.polygonLayers) {
          const surfaceMask = layer.surface === 'wall' ? wall : ceiling;

          if (!surfaceMask) continue;

          const surfaceValue = getMaskValue(surfaceMask, x, y);
          if (surfaceValue <= 20) continue;

          const layerX = Math.min(layer.mask.width - 1, Math.floor((x * layer.mask.width) / width));
          const layerY = Math.min(
            layer.mask.height - 1,
            Math.floor((y * layer.mask.height) / height),
          );
          const layerIndex = (layerY * layer.mask.width + layerX) * 4;
          const coverage = layer.mask.data[layerIndex + 3];

          if (coverage <= 0) continue;

          const [r, g, b] = blend(
            currentRed,
            currentGreen,
            currentBlue,
            layer.shade,
            (coverage / 255) * (layer.opacity / 100),
          );

          currentRed = r;
          currentGreen = g;
          currentBlue = b;
        }

        output.data[index] = currentRed;
        output.data[index + 1] = currentGreen;
        output.data[index + 2] = currentBlue;
        output.data[index + 3] = 255;
      }
    }

    context.clearRect(0, 0, width, height);
    context.putImageData(output, 0, 0);
  }

  protected async retryDetection(): Promise<void> {
    const image = document.querySelector('.image-stage img') as HTMLImageElement | null;

    if (image) {
      await this.onRoomImageLoad(image);
    }
  }

  protected resetPhoto(): void {
    this.detectionRequest++;

    this.roomPhoto.set(null);
    this.wallMask = null;
    this.ceilingMask = null;
    this.polygonLayers = [];

    this.wallBaseShade = '#356B45';
    this.wallBaseOpacity = 70;
    this.ceilingBaseShade = '#356B45';
    this.ceilingBaseOpacity = 70;

    this.selectedShade.set('Forest Green');
    this.opacity.set(70);

    this.surfaceMode.set('wall');
    this.isDrawing = false;
    this.lastBrushPoint = null;
    this.cancelPolygonSelection();
    this.showOriginal.set(false);

    this.isDetecting.set(false);
    this.isDetected.set(false);
    this.detectionError.set('');

    sessionStorage.removeItem('walloraRoomPhoto');
  }

  protected goHome(): void {
    window.location.href = '/';
  }
}
