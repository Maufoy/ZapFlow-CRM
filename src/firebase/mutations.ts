'use client';

import { Firestore, collection, addDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { Template } from '@/lib/types';

type CreateTemplatePayload = Omit<Template, 'id'>;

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
