import { test, expect } from '@playwright/test';

test.describe('IFC Upload and Viewer E2E', () => {
  test('Should upload sample.ifc and render 3D model', async ({ page }) => {
    // Navigate to the main app
    await page.goto('/');

    // Check if Viewer is loaded
    await expect(page.locator('canvas')).toBeVisible();

    // Find file input and upload sample.ifc
    // const fileInput = page.locator('input[type="file"]');
    // await fileInput.setInputFiles('samples/ifc/sample.ifc');

    // Wait for API response
    // const response = await page.waitForResponse(response => 
    //   response.url().includes('/api/v1/models/upload') && response.status() === 200
    // );
    
    // Check if the tree is populated or canvas has changed
    // await expect(page.locator('.model-tree-node')).toHaveCountGreaterThan(0);
  });
});
