export default function PrivacyPage() {
  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "60px 24px", fontFamily: "system-ui, sans-serif", color: "#1e293b", lineHeight: 1.7 }}>
      <h1 style={{ fontSize: "2rem", fontWeight: 800, marginBottom: 8 }}>Privacy Policy</h1>
      <p style={{ color: "#64748b", marginBottom: 40 }}>Last updated: December 1, 2026 — Zorvyn AI by Zorvyn</p>

      <h2>1. Information We Collect</h2>
      <p>We collect information you provide when you register, including your email address and name. We also collect content you create (prompts, generated images, social media posts) and usage data.</p>

      <h2>2. How We Use Your Information</h2>
      <p>We use your information to provide and improve our AI image generation and social media scheduling services, authenticate your account, and send you service-related communications.</p>

      <h2>3. Social Media Integrations</h2>
      <p>When you connect LinkedIn, Instagram, or Facebook, we store access tokens solely to publish content on your behalf. We do not read your social media contacts or private messages. You can revoke access at any time from your account settings.</p>

      <h2>4. Data Sharing</h2>
      <p>We do not sell your personal data. We share data only with service providers necessary to operate our platform (cloud hosting, AI APIs) under strict confidentiality agreements.</p>

      <h2>5. Data Retention</h2>
      <p>Generated images are stored on our servers. You may delete your account and all associated data at any time by contacting us.</p>

      <h2>6. Security</h2>
      <p>We use industry-standard encryption (HTTPS/TLS) and secure token storage. Access tokens are encrypted at rest.</p>

      <h2>7. Your Rights</h2>
      <p>You have the right to access, correct, or delete your personal data. Contact us at <a href="mailto:privacy@zorvyn.ai">privacy@zorvyn.ai</a> for any requests.</p>

      <h2>8. Contact</h2>
      <p>Zorvyn AI — <a href="mailto:privacy@zorvyn.ai">privacy@zorvyn.ai</a></p>
    </div>
  );
}
