import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ErrorMessage, Field, Form, Formik } from "formik";
import { object, string, mixed } from "yup";
import { createNote, notesQueryKey } from "../../services/noteService";
import { NOTE_TAGS } from "../../types/note";
import type { NewNote, NoteTag } from "../../types/note";
import css from "./NoteForm.module.css";

interface NoteFormProps {
  onCancel: () => void;
  onCreated: () => void;
}

const initialValues: NewNote = { title: "", content: "", tag: "Todo" };
const validationSchema = object({
  title: string()
    .trim()
    .min(3, "Use at least 3 characters.")
    .max(50, "Use no more than 50 characters.")
    .required("Enter a title."),
  content: string().max(500, "Use no more than 500 characters."),
  tag: mixed<NoteTag>()
    .oneOf(NOTE_TAGS, "Choose a valid tag.")
    .required("Choose a tag."),
});

export default function NoteForm({ onCancel, onCreated }: NoteFormProps) {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: createNote,
    onSuccess: () => {
      onCreated();
      return queryClient.invalidateQueries({ queryKey: notesQueryKey });
    },
  });

  return (
    <Formik<NewNote>
      initialValues={initialValues}
      validationSchema={validationSchema}
      onSubmit={async (values, { setStatus }) => {
        setStatus(undefined);
        try {
          await createMutation.mutateAsync({
            ...values,
            title: values.title.trim(),
          });
        } catch {
          setStatus("The note could not be created. Please try again.");
        }
      }}
    >
      {({ isSubmitting, errors, touched, status }) => (
        <Form className={css.form} noValidate aria-busy={isSubmitting}>
          <div className={css.formGroup}>
            <label htmlFor="title">Title</label>
            <Field
              id="title"
              type="text"
              name="title"
              className={css.input}
              aria-required="true"
              aria-invalid={Boolean(touched.title && errors.title)}
              aria-describedby={
                touched.title && errors.title ? "title-error" : undefined
              }
            />
            <ErrorMessage
              name="title"
              component="span"
              id="title-error"
              className={css.error}
            />
          </div>
          <div className={css.formGroup}>
            <label htmlFor="content">Content</label>
            <Field
              id="content"
              name="content"
              as="textarea"
              rows={8}
              className={css.textarea}
              aria-invalid={Boolean(touched.content && errors.content)}
              aria-describedby={
                touched.content && errors.content ? "content-error" : undefined
              }
            />
            <ErrorMessage
              name="content"
              component="span"
              id="content-error"
              className={css.error}
            />
          </div>
          <div className={css.formGroup}>
            <label htmlFor="tag">Tag</label>
            <Field
              id="tag"
              name="tag"
              as="select"
              className={css.select}
              aria-required="true"
              aria-invalid={Boolean(touched.tag && errors.tag)}
              aria-describedby={
                touched.tag && errors.tag ? "tag-error" : undefined
              }
            >
              {NOTE_TAGS.map((tag) => (
                <option value={tag} key={tag}>
                  {tag}
                </option>
              ))}
            </Field>
            <ErrorMessage
              name="tag"
              component="span"
              id="tag-error"
              className={css.error}
            />
          </div>
          {typeof status === "string" && (
            <p className={css.error} role="alert">
              {status}
            </p>
          )}
          <div className={css.actions}>
            <button
              type="button"
              className={css.cancelButton}
              onClick={onCancel}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={css.submitButton}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating…" : "Create note"}
            </button>
          </div>
        </Form>
      )}
    </Formik>
  );
}
