import { registerRootComponent } from 'expo';
import App from './App';

// Garante inicialização correta tanto no Expo Go quanto no APK Android nativo (EAS Build)
registerRootComponent(App);
