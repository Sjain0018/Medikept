import * as Speech from 'expo-speech';
import { Language, MealRelation } from '../types/models.types';

export function speakMedicineReminder(params: {
  medicineName: string;
  dosage: string;
  mealRelation: MealRelation;
  language: Language;
  customText?: string;
}): void {
  Speech.stop();

  if (params.customText) {
    Speech.speak(params.customText, {
      language: params.language === 'hi' ? 'hi-IN' : 'en-IN',
      rate: 0.88,
    });
    return;
  }

  if (params.language === 'hi') {
    const mealMap: Record<MealRelation, string> = {
      before_food: 'खाने से पहले',
      after_food: 'खाने के बाद',
      with_food: 'खाने के साथ',
      anytime: '',
    };
    const text = `कृपया अपनी दवाई ${params.medicineName}, ${params.dosage}, ${mealMap[params.mealRelation]} लें।`;
    Speech.speak(text, { language: 'hi-IN', rate: 0.85 });
    return;
  }

  const mealEn: Record<MealRelation, string> = {
    before_food: 'before food',
    after_food: 'after food',
    with_food: 'with food',
    anytime: 'anytime',
  };
  const text = `Time for your medicine. Please take ${params.medicineName}, ${params.dosage}, ${mealEn[params.mealRelation]}.`;
  Speech.speak(text, { language: 'en-IN', rate: 0.9 });
}
