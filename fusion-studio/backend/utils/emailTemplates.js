const resetPasswordEmail = ({ name, resetUrl }) => {
  const subject = 'Reset your AI Video Fusion Studio password';
  const text =
    `Hi ${name || 'there'},\n\n` +
    `You requested a password reset. Open the link below to choose a new password. ` +
    `It expires in 15 minutes.\n\n${resetUrl}\n\n` +
    `If you didn't request this, you can safely ignore this email.`;
  const html = `
  <div style="background:#0a0710;padding:40px 0;font-family:Inter,Arial,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#120c1d;border:1px solid #ffffff14;border-radius:16px;overflow:hidden;">
      <div style="padding:28px 32px;border-bottom:1px solid #ffffff0f;">
        <span style="font-size:16px;font-weight:600;color:#ffffff;">Fusion<span style="color:#a78bfa;">Studio</span></span>
      </div>
      <div style="padding:32px;">
        <h1 style="margin:0 0 12px;font-size:20px;color:#ffffff;">Reset your password</h1>
        <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#94a3b8;">
          Hi ${name || 'there'}, we received a request to reset your password. Click below to choose a new one. This link expires in 15 minutes.
        </p>
        <a href="${resetUrl}" style="display:inline-block;background:linear-gradient(90deg,#7c3aed,#06b6d4);color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:12px;">
          Reset password
        </a>
        <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#64748b;">
          If you didn't request this, you can safely ignore this email. For security, the link expires in 15 minutes.
        </p>
      </div>
    </div>
  </div>`;
  return { subject, text, html };
};

module.exports = { resetPasswordEmail };
