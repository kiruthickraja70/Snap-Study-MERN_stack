import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

test.describe('Snap & Study E2E Journeys', () => {
  test('landing page renders and navigates to login & register', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Turn Dense Study Materials into Clear, Exam-Ready Knowledge.')).toBeVisible();

    await page.getByRole('link', { name: 'Register' }).click();
    await expect(page).toHaveURL(/\/register$/);

    // Client-side validation check
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page.getByText('Name must be at least 2 characters.')).toBeVisible();

    await page.getByRole('link', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('authenticated user can register, upload a document, and navigate pages', async ({ page }) => {
    const uniqueEmail = `student_${Date.now()}@example.com`;
    const sampleFile = path.join(os.tmpdir(), `e2e_study_${Date.now()}.txt`);
    fs.writeFileSync(
      sampleFile,
      'Cellular respiration converts glucose and oxygen into ATP, carbon dioxide, and water.'
    );

    try {
      await page.goto('/register');
      await page.getByLabel('Full Name').fill('E2E Student');
      await page.getByLabel('Email Address').fill(uniqueEmail);
      await page.getByLabel('Password', { exact: true }).fill('Password123!');
      await page.getByLabel('Confirm Password').fill('Password123!');
      await page.getByRole('button', { name: 'Create Account' }).click();

      await expect(page).toHaveURL(/\/dashboard$/);
      await expect(page.getByText('Welcome back, E2E Student')).toBeVisible();

      await page.goto('/documents');
      await page.locator('#doc-file-input').setInputFiles(sampleFile);
      await page.getByLabel('Title (optional)').fill('Cellular Respiration Notes');
      await page.getByLabel('Subject').fill('Biology');
      await page.getByRole('button', { name: 'Upload' }).click();

      await expect(page.getByText('Cellular Respiration Notes')).toBeVisible();
    } finally {
      fs.unlinkSync(sampleFile);
    }
  });
});
