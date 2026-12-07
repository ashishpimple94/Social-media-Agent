import { BookOpen } from "./Icons";
import { FacebookIcon, InstagramIcon, LinkedInIcon } from "./SocialIcons";

const GUIDES = [
  {
    name: "LinkedIn",
    Icon: LinkedInIcon,
    summary: "Personal profiles and company Pages",
    tokenUrl: "https://www.linkedin.com/developers/tools/oauth",
    connection: "In Manage accounts, choose LinkedIn → Custom Token. For a personal profile, use a member token with openid, profile, and w_member_social. Click Check LinkedIn token, confirm the profile, then save.",
    destination: "For a company Page, use a token with w_organization_social and a Page role that can publish. Enter the Page’s organization URN so the post is attributed to the Page.",
    publish: "Publish a text post or an image with a caption. Confirm whether the destination is your profile or the company Page before approving.",
    boost: "On the published company Page post, an eligible Page admin can select Boost and review the audience, dates, and budget on LinkedIn.",
    boostUrl: "https://www.linkedin.com/help/lms/answer/a446611/boost-a-post-from-a-linkedin-page",
  },
  {
    name: "Facebook",
    Icon: FacebookIcon,
    summary: "Facebook Pages",
    tokenUrl: "https://developers.facebook.com/tools/explorer/",
    connection: "In Manage accounts, choose Facebook → Custom Token. Enter a Meta Page access token authorized to publish and the numeric Facebook Page ID.",
    destination: "Use the Page you manage as the destination. After publishing, check that Page’s feed.",
    publish: "Publish a text update or an image with a caption. Check the Page name before approving.",
    boost: "Open the published post on your Page or in Meta Business Suite. Choose Boost post if available and review the campaign settings before confirming.",
    boostUrl: "https://www.facebook.com/business/pages/boost-post",
  },
  {
    name: "Instagram",
    Icon: InstagramIcon,
    summary: "Instagram Business accounts",
    tokenUrl: "https://developers.facebook.com/tools/explorer/",
    connection: "In Manage accounts, choose Instagram → Custom Token. Enter the Meta access token authorized for publishing and the Instagram Business Account ID. This connection uses the Business account linked to your Facebook Page.",
    destination: "Use the Instagram account ID from Meta. If you connect Facebook too, use the same linked Page credentials because Zorvyn shares the Meta token across both connections.",
    publish: "Create a visual in Creative Studio. Select the image and caption before approving the Instagram post.",
    boost: "Open the eligible published post on Instagram or in Meta Business Suite, then review the audience, duration, and budget before boosting.",
    boostUrl: "https://www.facebook.com/business/instagram/boost-instagram-posts",
  },
] as const;

interface PublishingGuideProps {
  onConnect: () => void;
  onNavigateSchedule: () => void;
}

export function PublishingGuide({ onConnect, onNavigateSchedule }: PublishingGuideProps) {
  return (
    <section className="studio-card overview-panel publishing-guide" aria-labelledby="publishing-guide-title">
      <header className="overview-section-heading">
        <h3 id="publishing-guide-title" className="card-title"><BookOpen size={18} aria-hidden="true" /> Publishing guide</h3>
      </header>
      <p>Use <strong>Custom Token</strong> for a live account. <strong>1-Click Connect</strong> is for sandbox testing.</p>
      <div className="publishing-guide-platforms">
        {GUIDES.map(({ name, Icon, summary, connection, destination, publish, boost, boostUrl, tokenUrl }) => (
          <details key={name}>
            <summary>
              <Icon size={19} aria-hidden="true" />
              <span><strong>{name}</strong><small>{summary}</small></span>
            </summary>
            <div className="publishing-guide-content">
              <h4>Connect</h4>
              <p>{connection}</p>
              <p>{destination}</p>
              <a href={tokenUrl} target="_blank" rel="noopener noreferrer">Open developer token tool <span aria-hidden="true">↗</span></a>
              <h4>Publish</h4>
              <p>{publish}</p>
              <h4>Boost a published post</h4>
              <p>{boost}</p>
              <a href={boostUrl} target="_blank" rel="noopener noreferrer">{name} boosting guide <span aria-hidden="true">↗</span></a>
            </div>
          </details>
        ))}
      </div>
      <div className="publishing-guide-steps">
        <h4>Publish now or schedule for later</h4>
        <p>In <strong>Review draft</strong>, confirm the caption, image, and destination. Choose <strong>Immediately after approval</strong> or set a future date and time in the timezone shown. After approving, check <strong>Post Scheduler</strong> for the result.</p>
        <p>Boosting is a paid action. Confirm the spend on LinkedIn or Meta after the post is published.</p>
      </div>
      <div className="overview-actions">
        <button className="action-btn" type="button" onClick={onConnect}>Manage accounts</button>
        <button className="btn-outline-sm" type="button" onClick={onNavigateSchedule}>Open scheduler</button>
      </div>
    </section>
  );
}
