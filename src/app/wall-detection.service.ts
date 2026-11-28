import { Injectable } from '@angular/core';
import { pipeline } from '@huggingface/transformers';

@Injectable({
  providedIn: 'root',
})
export class WallDetectionService {
  private segmenter: any = null;
  private loadingPromise: Promise<any> | null = null;

  private readonly modelName = 'Xenova/segformer-b0-finetuned-ade-512-512';

  private readonly maskThreshold = 128;
  private readonly edgeBlur = 1.2;

  async loadModel(): Promise<void> {
    if (this.segmenter) return;

    if (!this.loadingPromise) {
      this.loadingPromise = pipeline('image-segmentation', this.modelName)
        .then((model) => {
          this.segmenter = model;
          return model;
        })
        .catch((error) => {
          this.loadingPromise = null;
          throw error;
        });
    }

    await this.loadingPromise;
  }

  async detectSurfaces(
    image: HTMLImageElement,
  ): Promise<{ wall: ImageData; ceiling: ImageData | null }> {
    await this.loadModel();

    const originalWidth = image.naturalWidth;
    const originalHeight = image.naturalHeight;

    if (!originalWidth || !originalHeight) {
      throw new Error('Invalid room image.');
    }

    const maxSize = 512;

    const scale = Math.min(maxSize / originalWidth, maxSize / originalHeight, 1);

    const width = Math.max(1, Math.round(originalWidth * scale));
    const height = Math.max(1, Math.round(originalHeight * scale));

    const inputCanvas = document.createElement('canvas');
    inputCanvas.width = width;
    inputCanvas.height = height;

    const inputContext = inputCanvas.getContext('2d');

    if (!inputContext) {
      throw new Error('Unable to resize the room image.');
    }

    inputContext.drawImage(image, 0, 0, width, height);

    const results = await this.segmenter(inputCanvas);

    if (!Array.isArray(results)) {
      throw new Error('AI returned an invalid segmentation result.');
    }

    const wallResult = results.find((item: any) => this.normalizeLabel(item.label) === 'wall');

    const ceilingResult = results.find(
      (item: any) => this.normalizeLabel(item.label) === 'ceiling',
    );

    if (!wallResult) {
      throw new Error('No wall was detected. Please try a clearer room photo.');
    }

    const wallMask = this.createMask(wallResult, results, 'wall', originalWidth, originalHeight);

    const ceilingMask = ceilingResult
      ? this.createMask(ceilingResult, results, 'ceiling', originalWidth, originalHeight)
      : null;

    return {
      wall: wallMask,
      ceiling: ceilingMask,
    };
  }

  async detectWall(image: HTMLImageElement): Promise<ImageData> {
    const surfaces = await this.detectSurfaces(image);
    return surfaces.wall;
  }

  private normalizeLabel(label: unknown): string {
    return String(label ?? '')
      .toLowerCase()
      .replace(/[_-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private createMask(
    surfaceResult: any,
    results: any[],
    targetLabel: string,
    originalWidth: number,
    originalHeight: number,
  ): ImageData {
    const surfaceCanvas = surfaceResult.mask?.toCanvas?.();

    if (!surfaceCanvas) {
      throw new Error('Unable to read the AI surface mask.');
    }

    const surfaceData = this.resizeMask(surfaceCanvas, originalWidth, originalHeight);

    const totalPixels = originalWidth * originalHeight;

    // Protect every detected class except the selected surface.
    const protectedPixels = new Uint8Array(totalPixels);

    for (const result of results) {
      const label = this.normalizeLabel(result.label);

      if (!label || label === targetLabel) {
        continue;
      }

      // Wall and ceiling should not block each other.
      if (
        (targetLabel === 'ceiling' && label === 'wall') ||
        (targetLabel === 'wall' && label === 'ceiling')
      ) {
        continue;
      }

      const objectCanvas = result.mask?.toCanvas?.();

      if (!objectCanvas) {
        continue;
      }

      const objectData = this.resizeMask(objectCanvas, originalWidth, originalHeight);

      for (let i = 0; i < totalPixels; i++) {
        const index = i * 4;

        const isVisible = objectData.data[index + 3] > 0;
        const isDetected = objectData.data[index] >= this.maskThreshold;

        if (isVisible && isDetected) {
          protectedPixels[i] = 1;
        }
      }
    }

    // Create the final binary surface mask.
    const output = new ImageData(originalWidth, originalHeight);

    for (let i = 0; i < totalPixels; i++) {
      const index = i * 4;

      const isSurface = surfaceData.data[index] >= this.maskThreshold;

      const isProtected = protectedPixels[i] === 1;

      const maskValue = isSurface && !isProtected ? 255 : 0;

      // IMPORTANT:
      // Store the actual mask value in RGB channels.
      // PaintEditor reads the red channel.
      output.data[index] = maskValue;
      output.data[index + 1] = maskValue;
      output.data[index + 2] = maskValue;

      // Keep pixels opaque so the mask value is preserved.
      output.data[index + 3] = 255;
    }

    // Smooth only the mask boundary.
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = originalWidth;
    maskCanvas.height = originalHeight;

    const maskContext = maskCanvas.getContext('2d', {
      willReadFrequently: true,
    });

    if (!maskContext) {
      return output;
    }

    maskContext.putImageData(output, 0, 0);

    const smoothCanvas = document.createElement('canvas');
    smoothCanvas.width = originalWidth;
    smoothCanvas.height = originalHeight;

    const smoothContext = smoothCanvas.getContext('2d', {
      willReadFrequently: true,
    });

    if (!smoothContext) {
      return output;
    }

    smoothContext.filter = `blur(${this.edgeBlur}px)`;
    smoothContext.drawImage(maskCanvas, 0, 0);
    smoothContext.filter = 'none';

    return smoothContext.getImageData(0, 0, originalWidth, originalHeight);
  }

  private resizeMask(sourceCanvas: HTMLCanvasElement, width: number, height: number): ImageData {
    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d', {
      willReadFrequently: true,
    });

    if (!context) {
      throw new Error('Unable to resize the AI mask.');
    }

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';

    context.drawImage(sourceCanvas, 0, 0, width, height);

    return context.getImageData(0, 0, width, height);
  }
}
