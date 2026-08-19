import { useEffect, useRef, useState } from 'react';
import Button from '../components/form/Button';
import FormSection from '../components/form/FormSection';
import RadioGroup from '../components/form/RadioGroup';
import RatingScale from '../components/form/RatingScale';
import TextArea from '../components/form/TextArea';
import TextField from '../components/form/TextField';
import PageShell from '../components/layout/PageShell';
import { useLanguage } from '../i18n/LanguageContext';

const ANSWER_MAX = 2000;

export default function RespondQuestionnairePage({ form }) {
  const { t } = useLanguage();
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);
  const firstInvalidRef = useRef(null);
  const shouldFocus = useRef(false);

  useEffect(() => {
    if (shouldFocus.current && firstInvalidRef.current) {
      firstInvalidRef.current.focus();
      shouldFocus.current = false;
    }
  });

  const setAnswer = (id, value) => setAnswers((current) => ({ ...current, [id]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();

    // Every question is required.
    const nextErrors = {};
    form.questions.forEach((question) => {
      const answer = answers[question.id];
      const blank = typeof answer === 'string' ? !answer.trim() : answer === undefined;
      if (!blank) return;
      if (question.type === 'multipleChoice') nextErrors[question.id] = t('validation.chooseOption');
      else if (question.type === 'rating') nextErrors[question.id] = t('validation.chooseRating');
      else nextErrors[question.id] = t('validation.answerRequired');
    });

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      shouldFocus.current = true;
      return;
    }

    const payload = {
      title: form.title,
      responses: form.questions.map((question) => ({
        question: question.text,
        type: question.type,
        answer: typeof answers[question.id] === 'string' ? answers[question.id].trim() : answers[question.id],
      })),
    };

    console.log('Questionnaire response', payload);
    setDone(true);
  };

  if (done) {
    return (
      <PageShell title={form.title}>
        <div className="success">
          <div className="success__badge" aria-hidden="true">✓</div>
          <h2 className="success__title">{t('respond.successTitle')}</h2>
          <p className="success__body">{t('respond.successBody', { title: form.title })}</p>
        </div>
      </PageShell>
    );
  }

  const firstInvalidId = form.questions.find((question) => errors[question.id])?.id;

  const renderQuestion = (question) => {
    const label = question.text;
    const error = errors[question.id];
    const ref = question.id === firstInvalidId ? firstInvalidRef : undefined;
    const common = { label, error };

    switch (question.type) {
      case 'long':
        return (
          <TextArea
            {...common}
            ref={ref}
            maxLength={ANSWER_MAX}
            value={answers[question.id] ?? ''}
            onChange={(event) => setAnswer(question.id, event.target.value)}
          />
        );
      case 'multipleChoice':
        return (
          <RadioGroup
            {...common}
            inputRef={ref}
            options={question.options}
            value={answers[question.id]}
            onChange={(value) => setAnswer(question.id, value)}
          />
        );
      case 'rating':
        return (
          <RatingScale
            {...common}
            inputRef={ref}
            value={answers[question.id]}
            lowLabel={t('respond.ratingLow')}
            highLabel={t('respond.ratingHigh')}
            onChange={(value) => setAnswer(question.id, value)}
          />
        );
      default:
        return (
          <TextField
            {...common}
            ref={ref}
            maxLength={ANSWER_MAX}
            value={answers[question.id] ?? ''}
            onChange={(event) => setAnswer(question.id, event.target.value)}
          />
        );
    }
  };

  return (
    <PageShell title={form.title} subtitle={form.description || undefined}>
      <form onSubmit={handleSubmit} noValidate>
        {Object.keys(errors).length > 0 && (
          <div className="form-alert" role="alert">{t('validation.answersHaveErrors')}</div>
        )}

        {form.questions.map((question, index) => (
          <FormSection key={question.id}>
            <p className="respond__counter">
              {t('respond.questionOf', { number: index + 1, total: form.questions.length })}
            </p>
            {renderQuestion(question)}
          </FormSection>
        ))}

        <div className="form-actions">
          <Button type="submit">{t('respond.submit')}</Button>
        </div>
      </form>
    </PageShell>
  );
}
