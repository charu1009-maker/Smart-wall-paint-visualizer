import { Component, signal } from '@angular/core';
import { WalloraAssistantService } from './wallora-assistant.service';

interface Shade {
  name: string;
  hex: string;
  description: string;
}

interface ChatMessage {
  id: number;
  sender: 'bot' | 'user';
  text: string;
}

@Component({
  selector: 'app-wallora-assistant',
  standalone: true,
  template: `
    <div class="assistant-widget">
      @if (isOpen()) {
        <section class="chat-window">
          <header class="chat-header">
            <div class="header-info">
              <div class="mini-avatar">W</div>
              <div>
                <h3>Wallora AI</h3>
                <span>Your personal room assistant</span>
              </div>
            </div>
            <button class="close-btn" (click)="isOpen.set(false)">×</button>
          </header>

          <div class="chat-body">
            @for (chat of chatMessages(); track chat.id) {
              <div class="bot-message" [class.user-message]="chat.sender === 'user'">
                @if (chat.sender === 'bot') {
                  <div class="message-avatar">W</div>
                }

                <div class="message-content">
                  {{ chat.text }}
                </div>
              </div>
            }

            @if (suggestion(); as shade) {
              <div class="suggestion-card">
                <span class="suggestion-label">MY COLOUR SUGGESTION</span>

                <div class="shade-preview">
                  <div class="shade-circle" [style.background]="shade.hex"></div>

                  <div>
                    <strong>{{ shade.name }}</strong>
                    <p>{{ shade.description }}</p>
                    <small>{{ shade.hex }}</small>
                  </div>
                </div>

                <div class="suggestion-actions">
                  <button class="accept-btn" (click)="acceptSuggestion()">Apply to Room</button>

                  <button class="reject-btn" (click)="rejectSuggestion()">Try Another</button>
                </div>
              </div>
            }

            @if (combination(); as pair) {
              <div class="suggestion-card combination-card">
                <span class="suggestion-label"> WALLORA TWO-COLOUR COMBINATION </span>

                <p class="combination-description">
                  These two shades work beautifully together! ✨
                </p>

                <div class="combination-shades">
                  @for (shade of pair; track shade.name; let i = $index) {
                    <div class="combination-shade">
                      <div class="shade-circle" [style.background]="shade.hex"></div>

                      <div class="combination-info">
                        <strong>{{ shade.name }}</strong>
                        <small>{{ shade.hex }}</small>
                        <span>{{ i === 0 ? 'Main Wall' : 'Accent Wall' }}</span>
                      </div>

                      <button class="combination-apply" (click)="applyCombinationShade(i)">
                        Apply
                      </button>
                    </div>
                  }
                </div>
              </div>
            }
          </div>

          <div class="quick-prompts">
            <button (click)="askQuestion('Suggest bedroom colours')">Bedroom</button>

            <button (click)="askQuestion('I want a luxury look')">Luxury</button>

            <button (click)="askQuestion('Suggest calm colours')">Calm</button>

            <button (click)="askQuestion('My room is small')">Small Room</button>

            <button (click)="askQuestion('I have wooden furniture')">Wooden Furniture</button>

            <button (click)="askQuestion('Suggest ceiling colours')">Ceiling</button>

            <button (click)="askQuestion('Suggest two colour combinations')">Two Colours</button>
          </div>

          <div class="chat-input">
            <input
              type="text"
              placeholder="Ask about room colours..."
              [value]="message()"
              (input)="updateMessage($event)"
              (keydown.enter)="sendMessage()"
            />

            <button (click)="sendMessage()">➤</button>
          </div>
        </section>
      }

      <button
        class="robot-button"
        (click)="isOpen.set(!isOpen())"
        aria-label="Open Wallora assistant"
      >
        <div
          class="robot"
          [class.happy]="mood() === 'happy'"
          [class.sad]="mood() === 'sad'"
          [class.thinking]="mood() === 'thinking'"
        >
          <div class="antenna"></div>

          <div class="robot-head">
            <div class="robot-eyes">
              <span></span>
              <span></span>
            </div>
            <div class="robot-mouth"></div>
          </div>

          <div class="robot-body">
            <span>W</span>
          </div>

          <div class="robot-arm left-arm"></div>
          <div class="robot-arm right-arm"></div>
        </div>

        <span class="robot-hint">Ask Wallora!</span>
      </button>
    </div>
  `,

  styles: [
    `
      .assistant-widget {
        position: fixed;
        right: 28px;
        bottom: 25px;
        z-index: 9999;
        font-family: Arial, sans-serif;
      }

      button {
        font: inherit;
        cursor: pointer;
      }

      .robot-button {
        background: transparent;
        border: none;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
      }

      .robot {
        width: 76px;
        height: 95px;
        position: relative;
        animation: float 3s ease-in-out infinite;
      }

      .antenna {
        position: absolute;
        width: 4px;
        height: 13px;
        background: #b99a63;
        top: 0;
        left: 36px;
        border-radius: 5px;
      }

      .antenna::after {
        content: '';
        position: absolute;
        width: 10px;
        height: 10px;
        background: #d9b979;
        border-radius: 50%;
        top: -7px;
        left: -3px;
      }

      .robot-head {
        position: absolute;
        top: 12px;
        left: 8px;
        width: 60px;
        height: 49px;
        background: #f2e8d5;
        border: 3px solid #b99a63;
        border-radius: 19px;
        box-shadow: 0 4px 10px #0002;
        z-index: 2;
      }

      .robot-eyes {
        display: flex;
        justify-content: center;
        gap: 15px;
        margin-top: 15px;
      }

      .robot-eyes span {
        width: 8px;
        height: 10px;
        border-radius: 50%;
        background: #34443c;
      }

      .robot-mouth {
        width: 12px;
        height: 6px;
        border-bottom: 2px solid #34443c;
        border-radius: 50%;
        margin: 3px auto;
      }

      .robot-body {
        position: absolute;
        width: 38px;
        height: 31px;
        top: 62px;
        left: 19px;
        border-radius: 12px;
        background: #c9d5c2;
        border: 2px solid #879b83;
        display: grid;
        place-items: center;
        color: #425747;
        font-weight: bold;
        font-size: 12px;
      }

      .robot-arm {
        position: absolute;
        top: 67px;
        width: 15px;
        height: 5px;
        border-radius: 5px;
        background: #b99a63;
      }

      .left-arm {
        left: 3px;
        transform: rotate(35deg);
      }

      .right-arm {
        right: 3px;
        transform: rotate(-35deg);
      }

      .robot-hint {
        background: #293c32;
        color: #f5ead6;
        font-size: 11px;
        padding: 6px 12px;
        border-radius: 20px;
        box-shadow: 0 3px 10px #0002;
      }

      .happy .robot-mouth {
        height: 9px;
        border-bottom-width: 3px;
      }

      .happy .left-arm {
        transform: rotate(-45deg) translateY(-8px);
      }

      .happy .right-arm {
        transform: rotate(45deg) translateY(-8px);
      }

      .sad .robot-mouth {
        border-bottom: none;
        border-top: 2px solid #34443c;
        height: 6px;
      }

      .thinking {
        animation: think 0.7s ease-in-out infinite alternate;
      }

      .chat-window {
        width: 340px;
        height: 490px;
        margin-bottom: 18px;
        background: #fffdf8;
        border: 1px solid #e7dfd0;
        border-radius: 20px;
        overflow: hidden;
        box-shadow: 0 12px 40px #0002;
        display: flex;
        flex-direction: column;
      }

      .chat-header {
        background: #293c32;
        color: #fff8e9;
        padding: 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .header-info {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .mini-avatar,
      .message-avatar {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        background: #e5d3ac;
        color: #293c32;
        display: grid;
        place-items: center;
        font-weight: bold;
        flex-shrink: 0;
      }

      .chat-header h3 {
        margin: 0 0 4px;
        font-size: 15px;
      }

      .chat-header span {
        font-size: 10px;
        color: #d8d0bd;
      }

      .close-btn {
        background: none;
        border: none;
        color: white;
        font-size: 25px;
      }

      .chat-body {
        flex: 1;
        padding: 16px;
        overflow-y: auto;
      }

      .bot-message {
        display: flex;
        align-items: flex-start;
        gap: 9px;
        margin-bottom: 12px;
      }

      .message-avatar {
        width: 28px;
        height: 28px;
        font-size: 12px;
      }

      .message-content {
        background: #f1eee5;
        color: #39463c;
        padding: 12px;
        border-radius: 4px 14px 14px 14px;
        font-size: 12px;
        line-height: 1.6;
        max-width: 235px;
        overflow-wrap: anywhere;
      }

      .user-message {
        justify-content: flex-end;
      }

      .user-message .message-content {
        background: #293c32;
        color: #fff8e9;
        border-radius: 14px 4px 14px 14px;
      }

      .quick-prompts {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        padding: 0 12px 10px;
        max-height: 90px;
        overflow-y: auto;
      }

      .quick-prompts button {
        background: #f1eee5;
        border: 1px solid #ddd4c3;
        color: #465648;
        border-radius: 15px;
        padding: 7px 9px;
        font-size: 10px;
      }

      .chat-input {
        display: flex;
        padding: 12px;
        border-top: 1px solid #eee7da;
        gap: 8px;
      }

      .chat-input input {
        flex: 1;
        min-width: 0;
        border: 1px solid #ddd4c3;
        border-radius: 20px;
        padding: 10px 13px;
        outline: none;
        font-size: 12px;
      }

      .chat-input button {
        background: #293c32;
        color: white;
        border: none;
        border-radius: 50%;
        width: 36px;
        height: 36px;
      }

      .suggestion-card {
        margin: 15px 0 0 37px;
        padding: 12px;
        background: #f7f4ec;
        border: 1px solid #e4dbc9;
        border-radius: 12px;
      }

      .suggestion-label {
        font-size: 9px;
        letter-spacing: 1px;
        color: #8a7652;
      }

      .shade-preview {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: 12px 0;
      }

      .shade-circle {
        width: 38px;
        height: 38px;
        flex-shrink: 0;
        border-radius: 50%;
        border: 1px solid #ddd;
      }

      .shade-preview strong {
        font-size: 12px;
        color: #354537;
      }

      .shade-preview p {
        font-size: 10px;
        color: #777;
        margin: 4px 0;
      }

      .shade-preview small {
        font-size: 9px;
        color: #8a7652;
      }

      .suggestion-actions {
        display: flex;
        gap: 8px;
      }

      .suggestion-actions button {
        border: none;
        padding: 8px 10px;
        border-radius: 15px;
        font-size: 10px;
      }

      .accept-btn {
        background: #293c32;
        color: white;
      }

      .reject-btn {
        background: #e8e2d6;
        color: #39463c;
      }

      .combination-card {
        margin-top: 12px;
      }

      .combination-description {
        font-size: 11px;
        color: #687467;
        line-height: 1.5;
        margin: 10px 0;
      }

      .combination-shades {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .combination-shade {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px;
        background: #fffdf8;
        border: 1px solid #e8e0d2;
        border-radius: 10px;
      }

      .combination-info {
        display: flex;
        flex: 1;
        min-width: 0;
        flex-direction: column;
        gap: 3px;
      }

      .combination-info strong {
        font-size: 11px;
        color: #354537;
      }

      .combination-info small {
        font-size: 9px;
        color: #8a7652;
      }

      .combination-info span {
        font-size: 9px;
        color: #829080;
      }

      .combination-apply {
        background: #293c32;
        color: white;
        border: none;
        border-radius: 12px;
        padding: 7px 10px;
        font-size: 10px;
        flex-shrink: 0;
      }

      @keyframes float {
        0%,
        100% {
          transform: translateY(0);
        }

        50% {
          transform: translateY(-8px);
        }
      }

      @keyframes think {
        from {
          transform: rotate(-5deg);
        }

        to {
          transform: rotate(5deg);
        }
      }

      @media (max-width: 480px) {
        .assistant-widget {
          right: 14px;
          bottom: 15px;
        }

        .chat-window {
          width: min(340px, calc(100vw - 28px));
          height: 430px;
        }

        .robot {
          transform: scale(0.9);
          transform-origin: bottom right;
        }
      }
    `,
  ],
})
export class WalloraAssistant {
  isOpen = signal(false);
  message = signal('');
  mood = signal<'idle' | 'happy' | 'sad' | 'thinking'>('idle');

  suggestion = signal<Shade | null>(null);
  combination = signal<[Shade, Shade] | null>(null);

  chatMessages = signal<ChatMessage[]>([
    {
      id: 1,
      sender: 'bot',
      text: "Hi! I'm Wallora, your room design buddy! ✨ Tell me which room you're designing or what kind of look you want. I'll help you choose the perfect colour!",
    },
  ]);

  private messageId = 1;
  private suggestionOptions: Shade[] = [];
  private suggestionIndex = 0;
  private selectedRoom = '';
  private waitingForMood = false;

  private readonly shades: Shade[] = [
    {
      name: 'Forest Green',
      hex: '#356B45',
      description: 'A rich, natural green for a bold and earthy look.',
    },
    {
      name: 'Sage Green',
      hex: '#A3B18A',
      description: 'A calm and refreshing shade for relaxing spaces.',
    },
    {
      name: 'Olive Green',
      hex: '#808000',
      description: 'A warm, earthy green with a sophisticated feel.',
    },
    {
      name: 'Mint Green',
      hex: '#98D8C8',
      description: 'A fresh and airy shade for a light atmosphere.',
    },
    {
      name: 'Royal Blue',
      hex: '#285A91',
      description: 'A confident blue for a striking interior.',
    },
    {
      name: 'Sky Blue',
      hex: '#87CEEB',
      description: 'A bright and open shade for peaceful rooms.',
    },
    {
      name: 'Navy Blue',
      hex: '#1B2A49',
      description: 'A deep blue for a rich, elegant appearance.',
    },
    {
      name: 'Powder Blue',
      hex: '#B0CDEB',
      description: 'A soft blue that keeps the room light.',
    },
    {
      name: 'Ivory White',
      hex: '#F5F0E1',
      description: 'A timeless neutral that makes rooms feel spacious.',
    },
    {
      name: 'Cream Beige',
      hex: '#E8DCC8',
      description: 'A gentle warm neutral for a welcoming room.',
    },
    {
      name: 'Warm Beige',
      hex: '#C8AD8D',
      description: 'A cosy neutral for a comfortable atmosphere.',
    },
    {
      name: 'Charcoal Grey',
      hex: '#454545',
      description: 'A modern dark neutral for a bold look.',
    },
    {
      name: 'Silver Grey',
      hex: '#BFC3C7',
      description: 'A clean, understated shade for modern spaces.',
    },
    {
      name: 'Greige',
      hex: '#B8AA98',
      description: 'A balanced mix of grey and beige.',
    },
    {
      name: 'Deep Terracotta',
      hex: '#A94F35',
      description: 'A warm earthy shade with character.',
    },
    {
      name: 'Peach',
      hex: '#FFCBA4',
      description: 'A cheerful, soft shade that feels inviting.',
    },
    {
      name: 'Mustard Yellow',
      hex: '#B58A16',
      description: 'A rich yellow accent for a lively interior.',
    },
    {
      name: 'Soft Yellow',
      hex: '#F4E3A1',
      description: 'A gentle yellow that adds warmth and light.',
    },
    {
      name: 'Rose Pink',
      hex: '#D98C9A',
      description: 'A muted pink for a graceful, cosy room.',
    },
    {
      name: 'Blush Pink',
      hex: '#F2C6C2',
      description: 'A delicate pink for a soft and elegant feel.',
    },
    {
      name: 'Plum Purple',
      hex: '#704078',
      description: 'A deep purple for a dramatic, luxurious mood.',
    },
    {
      name: 'Lavender',
      hex: '#C4B5D8',
      description: 'A gentle purple for a peaceful atmosphere.',
    },
    {
      name: 'Midnight Black',
      hex: '#252525',
      description: 'A dramatic shade for a contemporary accent wall.',
    },
    {
      name: 'Chocolate Brown',
      hex: '#654321',
      description: 'A deep brown that creates a grounded, cosy feel.',
    },
    {
      name: 'Burgundy',
      hex: '#800020',
      description: 'A rich red tone for a sophisticated interior.',
    },
    {
      name: 'Teal',
      hex: '#008080',
      description: 'A balanced blue-green shade with a fresh character.',
    },
  ];

  constructor(private assistantService: WalloraAssistantService) {}

  updateMessage(event: Event): void {
    this.message.set((event.target as HTMLInputElement).value);
  }

  askQuestion(question: string): void {
    this.message.set(question);
    this.sendMessage();
  }

  private addMessage(sender: 'bot' | 'user', text: string): void {
    this.chatMessages.update((messages) => [
      ...messages,
      {
        id: ++this.messageId,
        sender,
        text,
      },
    ]);
  }

  sendMessage(): void {
    const originalText = this.message().trim();

    if (!originalText) return;

    const text = originalText.toLowerCase();

    this.addMessage('user', originalText);
    this.message.set('');
    this.mood.set('thinking');

    // Greeting
    if (/^(hi|hello|hey|hai|good morning|good evening)[!. ]*$/.test(text)) {
      this.addMessage(
        'bot',
        'Hello! 😊 Which room are you planning to design today? Bedroom, living room or any other room?',
      );

      this.finishThinking();
      return;
    }

    // Help
    if (
      text.includes('how to use') ||
      text.includes('how does') ||
      text.includes('what can you do') ||
      text.includes('help me')
    ) {
      this.addMessage(
        'bot',
        'I can suggest colours based on your room, mood, room size and furniture. I can also recommend ceiling shades and two-colour combinations. Choose a suggestion and preview it in your room!',
      );

      this.finishThinking();
      return;
    }

    // Cancel suggestion
    if (
      (this.suggestion() || this.combination()) &&
      /^(no|cancel|not now|don't apply|do not apply)[!. ]*$/.test(text)
    ) {
      this.suggestion.set(null);
      this.combination.set(null);

      this.addMessage(
        'bot',
        'No problem! Your room has not been changed. Let me know if you want another suggestion.',
      );

      this.finishThinking();
      return;
    }

    // Natural confirmation
    if (
      this.suggestion() &&
      /^(yes|apply|apply it|okay|ok|confirm|go ahead|sure|do it|looks good)[!. ]*$/.test(text)
    ) {
      this.acceptSuggestion();
      return;
    }

    // Try another through text
    if (
      this.suggestion() &&
      (text.includes('another') ||
        text.includes('different colour') ||
        text.includes('different color'))
    ) {
      this.rejectSuggestion();
      return;
    }

    // Smart feature detection
    if (
      text.includes('small room') ||
      text.includes('small bedroom') ||
      text.includes('small space') ||
      text.includes('make room bigger') ||
      text.includes('spacious') ||
      text.includes('room is small')
    ) {
      this.showSmartSuggestions('small');
      return;
    }

    if (
      text.includes('wooden furniture') ||
      text.includes('wood furniture') ||
      text.includes('wooden') ||
      text.includes('wood furniture')
    ) {
      this.showSmartSuggestions('wooden');
      return;
    }

    if (text.includes('ceiling') || text.includes('roof colour') || text.includes('roof color')) {
      this.showSmartSuggestions('ceiling');
      return;
    }

    if (
      text.includes('two colour') ||
      text.includes('two color') ||
      text.includes('combination') ||
      text.includes('colour combination') ||
      text.includes('color combination') ||
      text.includes('accent wall')
    ) {
      this.showCombination();
      return;
    }

    // Detect room type
    const roomTypes = [
      'bedroom',
      'living room',
      'kitchen',
      'dining room',
      'kids room',
      'study room',
    ];

    const detectedRoom = roomTypes.find((room) => text.includes(room));

    if (detectedRoom) {
      this.selectedRoom = detectedRoom;
    }

    // Detect exact shade name
    const directShade = this.shades.find((shade) => text.includes(shade.name.toLowerCase()));

    if (directShade) {
      this.waitingForMood = false;
      this.showShade(directShade.name);
      return;
    }

    // Detect design preferences
    const moodKeywords: Record<string, string[]> = {
      peaceful: ['peaceful', 'calm', 'relax', 'relaxing', 'soft', 'soothing'],
      luxury: ['luxury', 'luxurious', 'elegant', 'rich', 'premium'],
      warm: ['warm', 'cosy', 'cozy', 'comfortable', 'welcoming'],
      bold: ['bold', 'dark', 'dramatic', 'strong'],
      fresh: ['fresh', 'bright', 'airy', 'light'],
    };

    let detectedMood = '';

    for (const [designMood, keywords] of Object.entries(moodKeywords)) {
      if (keywords.some((word) => text.includes(word))) {
        detectedMood = designMood;
        break;
      }
    }

    // Answer to follow-up question
    if (this.waitingForMood) {
      if (detectedMood) {
        this.waitingForMood = false;
        this.suggestByMood(detectedMood);
        return;
      }

      this.addMessage(
        'bot',
        'Could you tell me what kind of look you prefer? For example, peaceful, luxury, warm, bold or fresh.',
      );

      this.finishThinking();
      return;
    }

    // Direct design preference
    if (detectedMood) {
      this.suggestByMood(detectedMood);
      return;
    }

    // Room without design preference
    if (detectedRoom) {
      this.waitingForMood = true;

      this.addMessage(
        'bot',
        `Nice! Let's design your ${detectedRoom}. 😊 Do you prefer a peaceful, luxury, warm, bold or fresh look?`,
      );

      this.finishThinking();
      return;
    }

    // Colour family preference
    const colourWords = [
      'green',
      'blue',
      'pink',
      'white',
      'purple',
      'yellow',
      'brown',
      'grey',
      'gray',
      'red',
      'neutral',
    ];

    if (colourWords.some((word) => text.includes(word))) {
      this.suggestionOptions = this.getSuggestions(text);
      this.suggestionIndex = 0;

      this.showCurrentSuggestion(
        'I found some colours matching your preference! Here is my first suggestion. ✨',
      );

      return;
    }

    // General conversation
    this.addMessage(
      'bot',
      'I can help you choose room colours! 😊 Tell me which room you are designing and whether you prefer a peaceful, luxury, warm or bold look. You can also ask about small-room colours, wooden furniture, ceilings or two-colour combinations.',
    );

    this.finishThinking();
  }

  private showSmartSuggestions(type: string): void {
    this.suggestion.set(null);
    this.combination.set(null);
    this.waitingForMood = false;

    const suggestions: Record<string, string[]> = {
      small: ['Ivory White', 'Powder Blue', 'Mint Green', 'Cream Beige'],

      wooden: ['Sage Green', 'Warm Beige', 'Cream Beige', 'Deep Terracotta'],

      ceiling: ['Ivory White', 'Soft Yellow', 'Cream Beige', 'Powder Blue'],
    };

    const messages: Record<string, string> = {
      small:
        'For a small room, light and soft shades can make the space feel more open and airy. Here is my suggestion! ✨',

      wooden:
        'Wooden furniture looks beautiful with earthy and warm shades. Here is a matching colour suggestion! 🌿',

      ceiling:
        'For ceilings, lighter shades like Ivory White and Cream Beige can create a brighter and more spacious feeling. Remember to switch your editor to Ceiling before applying!',
    };

    this.suggestionOptions = suggestions[type]
      .map((name) => this.shades.find((shade) => shade.name === name))
      .filter((shade): shade is Shade => !!shade);

    this.suggestionIndex = 0;

    this.showCurrentSuggestion(messages[type]);
  }

  private showCombination(): void {
    this.suggestion.set(null);
    this.waitingForMood = false;

    const first = this.shades.find((shade) => shade.name === 'Sage Green');

    const second = this.shades.find((shade) => shade.name === 'Cream Beige');

    if (!first || !second) return;

    this.combination.set([first, second]);

    this.addMessage(
      'bot',
      'Here is a lovely two-colour combination! 🌿 Sage Green gives a natural look, while Cream Beige adds warmth. You can apply each shade to a different wall or layer.',
    );

    this.finishThinking();
  }

  applyCombinationShade(index: number): void {
    const pair = this.combination();

    if (!pair || !pair[index]) return;

    const shade = pair[index];

    this.assistantService.applyShade(shade.name, shade.hex);

    const otherShade = pair[index === 0 ? 1 : 0];

    this.addMessage(
      'bot',
      `${shade.name} selected! 💚 To create the two-colour look, select another wall or layer in the editor and apply the second shade: ${otherShade.name}.`,
    );

    this.mood.set('happy');
    this.finishThinking();
  }

  private suggestByMood(designMood: string): void {
    const suggestions: Record<string, string[]> = {
      peaceful: ['Sage Green', 'Lavender', 'Powder Blue', 'Mint Green'],
      luxury: ['Navy Blue', 'Burgundy', 'Plum Purple', 'Greige'],
      warm: ['Warm Beige', 'Cream Beige', 'Peach', 'Deep Terracotta'],
      bold: ['Charcoal Grey', 'Midnight Black', 'Forest Green', 'Navy Blue'],
      fresh: ['Mint Green', 'Sky Blue', 'Ivory White', 'Soft Yellow'],
    };

    const names = suggestions[designMood] || ['Sage Green', 'Cream Beige'];

    this.suggestionOptions = names
      .map((name) => this.shades.find((shade) => shade.name === name))
      .filter((shade): shade is Shade => !!shade);

    this.suggestionIndex = 0;

    this.showCurrentSuggestion(
      `A ${designMood} look is a lovely choice for your ${this.selectedRoom || 'room'}! ✨ Here is a colour you can try. Would you like to preview it?`,
    );
  }

  private showShade(name: string): void {
    const shade = this.shades.find((item) => item.name === name);

    if (!shade) return;

    this.suggestionOptions = [shade];
    this.suggestionIndex = 0;
    this.suggestion.set(shade);

    this.addMessage(
      'bot',
      `Great choice! ${shade.name} could look beautiful in your room. Would you like to apply it to your preview?`,
    );

    this.finishThinking();
  }

  private showCurrentSuggestion(text: string): void {
    this.suggestion.set(this.suggestionOptions[this.suggestionIndex] || null);

    this.addMessage('bot', text);

    this.finishThinking();
  }

  private getSuggestions(text: string): Shade[] {
    let names: string[];

    if (text.includes('green')) {
      names = ['Sage Green', 'Forest Green', 'Olive Green', 'Mint Green'];
    } else if (text.includes('blue')) {
      names = ['Sky Blue', 'Royal Blue', 'Navy Blue', 'Powder Blue'];
    } else if (text.includes('pink')) {
      names = ['Blush Pink', 'Rose Pink', 'Peach'];
    } else if (text.includes('purple')) {
      names = ['Lavender', 'Plum Purple'];
    } else if (text.includes('yellow')) {
      names = ['Soft Yellow', 'Mustard Yellow'];
    } else if (text.includes('brown')) {
      names = ['Chocolate Brown', 'Warm Beige'];
    } else if (text.includes('grey') || text.includes('gray')) {
      names = ['Silver Grey', 'Charcoal Grey', 'Greige'];
    } else if (text.includes('red')) {
      names = ['Burgundy', 'Deep Terracotta'];
    } else {
      names = ['Ivory White', 'Cream Beige', 'Greige'];
    }

    return names
      .map((name) => this.shades.find((shade) => shade.name === name))
      .filter((shade): shade is Shade => !!shade);
  }

  acceptSuggestion(): void {
    const shade = this.suggestion();

    if (!shade) return;

    this.assistantService.applyShade(shade.name, shade.hex);

    this.addMessage(
      'bot',
      `${shade.name} selected! 💚 Your room preview is being updated. You can try another colour anytime.`,
    );

    this.suggestion.set(null);
    this.mood.set('happy');

    this.finishThinking();
  }

  rejectSuggestion(): void {
    if (!this.suggestionOptions.length) return;

    this.mood.set('thinking');

    this.suggestionIndex = (this.suggestionIndex + 1) % this.suggestionOptions.length;

    this.suggestion.set(this.suggestionOptions[this.suggestionIndex]);

    this.addMessage('bot', 'No problem! Here is another colour suggestion. What do you think? ✨');

    this.finishThinking();
  }

  private finishThinking(): void {
    setTimeout(() => {
      this.mood.set('idle');
    }, 700);
  }
}
