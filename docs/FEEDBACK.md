# Private feedback

The browser posts a URL-encoded form to the Inertance Cloudflare Worker. A matching submission reference confirms the message and mail jobs were saved in D1. A five-second timeout preserves the form. Retrying unchanged content reuses the submission reference. A title of up to 200 characters and a message of up to 24,000 characters are required.

Brevo handles mail in the background. Providing an optional email queues a receipt. The owner can mark an issue fixed or a suggestion implemented to queue an update. Mail acceptance and inbox placement must be verified separately. See the privacy notice in source/index.html.

Run node tools/check-feedback.cjs for intercepted browser tests.
