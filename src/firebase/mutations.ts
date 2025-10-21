'use client';

import { Firestore, collection, addDoc, doc, updateDoc as firestoreUpdateDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { Template } from '@/lib/types';

type CreateTemplatePayload = Omit<Template, 'id'>;
type UpdateTemplatePayload = Partial<Omit<Template, 'id' | 'userId'>>;

/**
 * Creates a new template document in Firestore without blocking.
 * It uses the error emitter to handle permission errors asynchronously.
 * @param firestore - The Firestore instance.
 * @param payload - The data for the new template.
 */
export function createTemplate(firestore: Firestore, payload: CreateTemplatePayload) {
  const templatesRef = collection(firestore, 'templates');
  
  // No `await` here. The operation is non-blocking.
  addDoc(templatesRef, payload)
    .catch((serverError) => {
      // If the write fails, create a detailed error object.
      const permissionError = new FirestorePermissionError({
        path: templatesRef.path,
        operation: 'create',
        requestResourceData: payload,
      });

      // Emit the error through the global emitter to be caught by the listener.
      errorEmitter.emit('permission-error', permissionError);
    });
}

/**
 * Updates an existing template document in Firestore.
 * This is an async function because updates are often triggered by direct user action
 * where immediate feedback (success/error) is expected.
 * @param firestore - The Firestore instance.
 * @param templateId - The ID of the template to update.
 * @param payload - The data to update.
 */
export async function updateTemplate(firestore: Firestore, templateId: string, payload: UpdateTemplatePayload) {
    const templateRef = doc(firestore, 'templates', templateId);
    try {
        await firestoreUpdateDoc(templateRef, payload);
    } catch (serverError) {
        const permissionError = new FirestorePermissionError({
            path: templateRef.path,
            operation: 'update',
            requestResourceData: payload,
        });
        errorEmitter.emit('permission-error', permissionError);
        // Re-throw the original error to be caught by the calling function's catch block
        throw serverError;
    }
}
