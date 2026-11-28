import { Injectable, EventEmitter } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class WalloraAssistantService {
  applyShade$ = new EventEmitter<{ name: string; hex: string }>();

  surfaceMode$ = new EventEmitter<'wall' | 'ceiling'>();

  applyShade(name: string, hex: string): void {
    this.applyShade$.emit({ name, hex });
  }

  setSurfaceMode(mode: 'wall' | 'ceiling'): void {
    this.surfaceMode$.emit(mode);
  }
}
