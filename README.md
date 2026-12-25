# App Store Connect MCP Server

A Model Context Protocol (**MCP 2026-07-28**) server for interacting with the **App Store Connect API 4.x** (up to 4.6.1). Built on `@modelcontextprotocol/server` v2 with a stateless core, it runs natively on **Cloudflare Workers** (`blog.cloudflare.com/mcp-v2`), **Node.js 22+ stateless HTTP**, and **local stdio** using WebCrypto ES256 JWT signing and Web Standard `fetch`.

[![Install MCP Server](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/install-mcp?name=app-store-connect&config=eyJjb21tYW5kIjoibnB4IC15IGdpdGh1YjpUaGUtQXJ0aWZpY2VyLW9mLUNpcGhlcnMtTExDL2FwcC1zdG9yZS1jb25uZWN0LW1jcC1zZXJ2ZXIifQ%3D%3D)

## Overview

The App Store Connect MCP Server bridges AI assistants and Apple's App Store Connect ecosystem. Migrated to the **MCP 2026-07-28** stateless specification and **App Store Connect API 4.6.1**, it eliminates session state, Durable Objects, and Node-only runtime dependencies (`axios`, `jsonwebtoken`, `sharp`), allowing a single codebase to run at the edge or locally.

**Key Benefits:**
- ⚡ **MCP 2026-07-28 Stateless Architecture**: Zero-session HTTP transport (`createMcpHandler`) with `server/discover`, `cacheHints`, and `Mcp-Method`/`Mcp-Name` header routing—no `Mcp-Session-Id` or Durable Objects required. See [docs/mcp-v2-stateless-architecture.md](docs/mcp-v2-stateless-architecture.md).
- ☁️ **Multi-Runtime Deployment**: Deploy to Cloudflare Workers (`/mcp`), run a standalone Node 22+ stateless HTTP server, or run over local `stdio` for Claude Desktop / Cursor.
- 🤖 **AI-Powered App Management**: Manage apps, builds, build uploads, versions, localizations, webhooks, accessibility declarations, and app tags in natural language.
- 📊 **Analytics, Performance & Reports**: Access App Store analytics, App Performance Overviews (4.5+), Customer Review Summarizations (4.0+), and gzipped Sales & Finance TSV reports (decompressed via Web Standard `DecompressionStream('gzip')`).
- 👥 **Streamlined Beta Testing**: Manage beta groups, testers, and beta feedback screenshots.
- 🔧 **Developer Tools Integration**: List Xcode project/workspace schemes in local/Node mode.
- 🔐 **WebCrypto ES256 Authentication**: Pure `crypto.subtle` JWT signing supporting both inline `APP_STORE_CONNECT_PRIVATE_KEY` and file-based `APP_STORE_CONNECT_P8_PATH`.

## Features

- **App Management**: List apps (with `bundleId` filter) and fetch detailed app info with 4.x includes (`retentionMessages`, `appCustomProductPages`, `inAppPurchasesV2`, `appStoreVersionExperimentsV2`, `androidToIosAppMappingDetails`, etc.).
- **Builds & Build Uploads (ASC 4.1+)**: List builds, list/get/create build uploads, and reserve build upload files (`list_builds`, `list_build_uploads`, `get_build_upload`, `create_build_upload`, `create_build_upload_file`).
- **Webhooks CRUD & Testing (ASC 4.0+)**: List, create, update, delete, ping/test webhooks, and inspect webhook deliveries.
- **Customer Review Summarizations (ASC 4.0+)**: Fetch AI-summarized customer review insights by platform and territory.
- **App Performance Overviews (ASC 4.5+)**: Retrieve `xcodeOverview` diagnostics (hangs, launches, disk writes) filtered by device type.
- **Accessibility Declarations (ASC 4.0+)**: List, get, create, update, and delete App Store accessibility nutrition labels across device families.
- **App Tags (ASC 4.0+)**: List and toggle visibility of App Store app tags.
- **Beta Testing**: List beta groups (with `appId`, `isInternalGroup`, `name`, `publicLinkEnabled` filters), manage group testers, and inspect beta feedback screenshots.
- **App Store Version Localizations**: Create versions (including `VISION_OS`), list versions (`appVersionState`), and update localization metadata.
- **Bundle IDs, Devices & Users**: Register bundle IDs/capabilities, list devices (including `APPLE_VISION_PRO`), and list team users.
- **Analytics, Sales & Finance Reports**: Create analytics report requests, download segments, and fetch gzipped sales/finance TSV reports.
- **Xcode Development Tools**: List schemes in `.xcodeproj` / `.xcworkspace` (enabled by default in `stdio`; opt-in via `ENABLE_XCODE_TOOLS=true` in Node HTTP).

## Installation

### Run Directly from GitHub (npx)

```bash
npx -y github:The-Artificer-of-Ciphers-LLC/app-store-connect-mcp-server
```

### Install from GitHub (npm)

```bash
npm install github:The-Artificer-of-Ciphers-LLC/app-store-connect-mcp-server
```

### Clone & Build from Source

```bash
git clone https://github.com/The-Artificer-of-Ciphers-LLC/app-store-connect-mcp-server.git
cd app-store-connect-mcp-server
npm install
npm run build
```

**Requirements:** Node.js 22+ (for local `stdio` / Node HTTP) or a Cloudflare Workers account (for remote `/mcp`).

## Configuration

### 1. Local `stdio` (Claude Desktop / Cursor)

Add to `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "app-store-connect": {
      "command": "npx",
      "args": [
        "-y",
        "github:The-Artificer-of-Ciphers-LLC/app-store-connect-mcp-server"
      ],
      "env": {
        "APP_STORE_CONNECT_KEY_ID": "YOUR_KEY_ID",
        "APP_STORE_CONNECT_ISSUER_ID": "YOUR_ISSUER_ID",
        "APP_STORE_CONNECT_P8_PATH": "/path/to/your/AuthKey_YOUR_KEY_ID.p8",
        "APP_STORE_CONNECT_VENDOR_NUMBER": "YOUR_VENDOR_NUMBER_OPTIONAL"
      }
    }
  }
}
```

You can also pass `APP_STORE_CONNECT_PRIVATE_KEY` instead of `APP_STORE_CONNECT_P8_PATH`.

If running from a local clone after `npm run build`, point directly to the built entrypoint instead of `npx`:

```json
{
  "mcpServers": {
    "app-store-connect": {
      "command": "node",
      "args": ["/path/to/app-store-connect-mcp-server/dist/src/index.js"],
      "env": {
        "APP_STORE_CONNECT_KEY_ID": "YOUR_KEY_ID",
        "APP_STORE_CONNECT_ISSUER_ID": "YOUR_ISSUER_ID",
        "APP_STORE_CONNECT_P8_PATH": "/path/to/your/AuthKey_YOUR_KEY_ID.p8"
      }
    }
  }
}
```

### 2. Cloudflare Workers (Stateless Remote `/mcp`)

This repository includes `wrangler.jsonc` (`compatibility_date: "2026-07-28"`, `main: "src/worker.ts"`) exposing:
- `POST /mcp` — Stateless MCP 2026-07-28 endpoint (`createMcpHandler` with `{ legacy: 'stateless' }`)
- `GET /health` — Health check returning `{ status: "ok", service, version }`

Configure your secrets with Wrangler and deploy:

```bash
npx wrangler secret put APP_STORE_CONNECT_KEY_ID
npx wrangler secret put APP_STORE_CONNECT_ISSUER_ID
npx wrangler secret put APP_STORE_CONNECT_PRIVATE_KEY
# Optional (enables download_sales_report and download_finance_report):
npx wrangler secret put APP_STORE_CONNECT_VENDOR_NUMBER

npx wrangler deploy
```

> **Note:** `APP_STORE_CONNECT_PRIVATE_KEY` is required on Cloudflare Workers because Workers have no local filesystem for `.p8` files. Xcode tools (`list_schemes`) are automatically disabled in the Worker entrypoint.

### 3. Node.js Stateless HTTP

Run the stateless HTTP server locally or in Docker:

```bash
npm run build
APP_STORE_CONNECT_KEY_ID=... \
APP_STORE_CONNECT_ISSUER_ID=... \
APP_STORE_CONNECT_PRIVATE_KEY="..." \
npm run start:http
```

Optional environment variables:
- `PORT` (default: `3000`)
- `HOST` (default: `127.0.0.1`; set `0.0.0.0` in containers)
- `ENABLE_XCODE_TOOLS` (set `"true"` to enable `list_schemes`)

The server validates `Host` and `Origin` headers for localhost security and serves `POST /mcp` and `GET /health`.

## Authentication

1. Generate an App Store Connect API Key in **App Store Connect → Users and Access → Integrations → App Store Connect API**.
2. Download the `.p8` private key file and note your **Key ID** and **Issuer ID**.
3. Provide the credentials using **one** of the two private key variables:
   - `APP_STORE_CONNECT_PRIVATE_KEY`: Inline PEM PKCS#8 private key contents (supports `\n`-escaped newlines). Works everywhere, including Cloudflare Workers and Docker.
   - `APP_STORE_CONNECT_P8_PATH`: Filesystem path to your `.p8` file. Supported in Node.js (`stdio` and `http`) via lazy dynamic import of `node:fs/promises`.
4. **Optional Sales & Finance Reports**:
   - `APP_STORE_CONNECT_VENDOR_NUMBER`: Your vendor number from App Store Connect ("Sales and Trends" or "Payments and Financial Reports"). Enables `download_sales_report` and `download_finance_report`.

---

## Complete Tool Reference

### 📱 App Management Tools

#### `list_apps`
Get a list of all apps in App Store Connect.

**Parameters:**
- `limit` (optional): Maximum number of apps to return (default: 100, max: 200)
- `bundleId` (optional): Filter by bundle identifier (`filter[bundleId]`)

#### `get_app_info`
Get detailed information about a specific app.

**Parameters:**
- `appId` (required): The ID of the app
- `include` (optional): Related resources to include: `appClips`, `appInfos`, `appStoreVersions`, `betaGroups`, `builds`, `appEncryptionDeclarations`, `appStoreIcon`, `ciProduct`, `preReleaseVersions`, `betaAppLocalizations`, `subscriptionGroups`, `retentionMessages`, `appCustomProductPages`, `inAppPurchasesV2`, `promotedPurchases`, `appEvents`, `subscriptionGracePeriod`, `gameCenterDetail`, `appStoreVersionExperimentsV2`, `androidToIosAppMappingDetails`

---

### 🚀 Builds & Build Uploads Tools (ASC 4.1+)

#### `list_builds`
List builds in App Store Connect (`GET /v1/builds`).

**Parameters:**
- `appId` (optional): Filter by app ID (`filter[app]`)
- `version` (optional): Filter by build number (`filter[version]`)
- `processingState` (optional): `PROCESSING`, `FAILED`, `INVALID`, `VALID`
- `limit` (optional): Maximum results (1–200)

#### `list_build_uploads`
List build uploads for an app (`GET /v1/apps/{id}/buildUploads`).

**Parameters:**
- `appId` (required): The ID of the app
- `platform` (optional): `IOS`, `MAC_OS`, `TV_OS`, `VISION_OS`
- `state` (optional): `AWAITING_UPLOAD`, `PROCESSING`, `COMPLETE`, `FAILED`
- `limit` (optional): Maximum results (1–200)

#### `get_build_upload`
Get details for a specific build upload (`GET /v1/buildUploads/{id}`).

**Parameters:**
- `buildUploadId` (required): The ID of the build upload
- `include` (optional): Related resources (e.g., `build`, `assetFile`)

#### `create_build_upload`
Create a new build upload record (`POST /v1/buildUploads`).

**Parameters:**
- `appId` (required): The ID of the app
- `cfBundleShortVersionString` (required): Marketing version string (e.g., `1.2.0`)
- `cfBundleVersion` (required): Build number string (e.g., `42`)
- `platform` (required): `IOS`, `MAC_OS`, `TV_OS`, `VISION_OS`

#### `create_build_upload_file`
Reserve multi-part upload operations for a build upload (`POST /v1/buildUploadFiles`).

**Parameters:**
- `buildUploadId` (required): The ID of the build upload
- `fileName` (required): File name (e.g., `App.ipa`)
- `fileSize` (required): File size in bytes
- `uti` (required): Uniform Type Identifier (e.g., `com.apple.ipa`)
- `assetType` (required): `ASSET` or `ASSET_DESCRIPTION`

---

### 🔔 Webhooks Tools (ASC 4.0+)

#### `list_webhooks`
List webhooks configured for an app (`GET /v1/apps/{id}/webhooks`).

**Parameters:**
- `appId` (required): The ID of the app
- `limit` (optional): Maximum results (1–200)

#### `create_webhook`
Create a new webhook (`POST /v1/webhooks`).

**Parameters:**
- `appId` (required): The ID of the app
- `name` (required): Webhook name
- `url` (required): HTTPS destination URL
- `secret` (required): Signing secret
- `enabled` (required): Whether the webhook is active
- `eventTypes` (required): Array of `WebhookEventType` values (e.g., `APP_STORE_VERSION_APP_VERSION_STATE_UPDATED`, `BUILD_UPLOAD_STATE_UPDATED`, `BUILD_BETA_DETAIL_EXTERNAL_BUILD_STATE_UPDATED`, `BETA_FEEDBACK_CRASH_SUBMISSION_CREATED`, `BETA_FEEDBACK_SCREENSHOT_SUBMISSION_CREATED`, `BACKGROUND_ASSET_VERSION_STATE_UPDATED`, etc.)

#### `update_webhook`
Update an existing webhook (`PATCH /v1/webhooks/{id}`).

**Parameters:**
- `webhookId` (required): The ID of the webhook
- `name`, `url`, `secret`, `enabled`, `eventTypes` (all optional)

#### `delete_webhook`
Delete a webhook (`DELETE /v1/webhooks/{id}`).

**Parameters:**
- `webhookId` (required): The ID of the webhook

#### `test_webhook`
Send a test ping to a webhook (`POST /v1/webhookPings`).

**Parameters:**
- `webhookId` (required): The ID of the webhook

#### `list_webhook_deliveries`
List delivery attempts for a webhook (`GET /v1/webhooks/{id}/deliveries`).

**Parameters:**
- `webhookId` (required): The ID of the webhook
- `deliveryState` (optional): Filter by delivery state (`SUCCEEDED`, `FAILED`, `PENDING`)
- `createdDateGreaterThanOrEqualTo` (optional): ISO 8601 timestamp filter
- `limit` (optional): Maximum results (1–200)

---

### 💬 Customer Review Summarizations (ASC 4.0+)

#### `get_customer_review_summarizations`
Get App Store Connect AI-generated customer review summaries (`GET /v1/apps/{id}/customerReviewSummarizations`).

**Parameters:**
- `appId` (required): The ID of the app
- `platform` (required): `IOS`, `MAC_OS`, `TV_OS`, `VISION_OS`
- `territory` (optional): Territory code filter (e.g., `USA`, `GBR`)
- `include` (optional): Include `territory`
- `limit` (optional): Maximum results (1–200)

---

### ⚡ App Performance Overviews (ASC 4.5+)

#### `get_app_performance_overview`
Get Xcode performance overview diagnostics (`GET /v1/apps/{id}/performanceOverviews`), including performance insights and top signatures (hangs, launches, disk writes).

**Parameters:**
- `appId` (required): The ID of the app
- `deviceType` (optional): Array of device type filters

---

### ♿ Accessibility Declarations (ASC 4.0+)

#### `list_accessibility_declarations`
List accessibility declarations for an app (`GET /v1/apps/{id}/accessibilityDeclarations`).

**Parameters:**
- `appId` (required): The ID of the app
- `deviceFamily` (optional): `IPHONE`, `IPAD`, `APPLE_TV`, `APPLE_WATCH`, `MAC`, `VISION`
- `state` (optional): `DRAFT`, `PUBLISHED`, `REPLACED`
- `limit` (optional): Maximum results (1–200)

#### `get_accessibility_declaration`
Get a specific accessibility declaration (`GET /v1/accessibilityDeclarations/{id}`).

**Parameters:**
- `accessibilityDeclarationId` (required): The ID of the accessibility declaration

#### `create_accessibility_declaration`
Create an accessibility declaration (`POST /v1/accessibilityDeclarations`).

**Parameters:**
- `appId` (required): The ID of the app
- `deviceFamily` (required): `IPHONE`, `IPAD`, `APPLE_TV`, `APPLE_WATCH`, `MAC`, `VISION`
- `supportsAudioDescriptions`, `supportsCaptions`, `supportsDarkInterface`, `supportsDifferentiateWithoutColorAlone`, `supportsLargerText`, `supportsReducedMotion`, `supportsSufficientContrast`, `supportsVoiceControl`, `supportsVoiceover` (all optional booleans)

#### `update_accessibility_declaration`
Update or publish an accessibility declaration (`PATCH /v1/accessibilityDeclarations/{id}`).

**Parameters:**
- `accessibilityDeclarationId` (required): The ID of the accessibility declaration
- `publish` (optional): Boolean to publish the declaration
- Any `supports*` boolean flags (optional)

#### `delete_accessibility_declaration`
Delete a draft accessibility declaration (`DELETE /v1/accessibilityDeclarations/{id}`).

**Parameters:**
- `accessibilityDeclarationId` (required): The ID of the accessibility declaration

---

### 🏷️ App Tags (ASC 4.0+)

#### `list_app_tags`
List App Store tags for an app (`GET /v1/apps/{id}/appTags`).

**Parameters:**
- `appId` (required): The ID of the app
- `limit` (optional): Maximum results (1–200)

#### `update_app_tag`
Update visibility of an app tag (`PATCH /v1/appTags/{id}`).

**Parameters:**
- `appTagId` (required): The ID of the app tag
- `visibleInAppStore` (required): Boolean visibility flag

---

### 👥 Beta Testing Tools

#### `list_beta_groups`
List all beta testing groups (internal and external).

**Parameters:**
- `limit` (optional): Maximum number of groups to return (default: 100, max: 200)
- `appId` (optional): Filter by app ID (`filter[app]`)
- `isInternalGroup` (optional): Filter by internal vs external group
- `name` (optional): Filter by group name
- `publicLinkEnabled` (optional): Filter by TestFlight public link status

#### `list_group_testers`
List testers in a specific beta group.

**Parameters:**
- `groupId` (required): The ID of the beta group
- `limit` (optional): Maximum number of testers to return (default: 100, max: 200)

#### `add_tester_to_group`
Add a new tester to a beta group.

**Parameters:**
- `groupId` (required): The ID of the beta group
- `email` (required): Email address of the tester
- `firstName` (optional): Tester's first name
- `lastName` (optional): Tester's last name

#### `remove_tester_from_group`
Remove a tester from a beta group.

**Parameters:**
- `groupId` (required): The ID of the beta group
- `testerId` (required): The ID of the tester

#### `list_beta_feedback_screenshots`
List beta feedback screenshot submissions.

**Parameters:**
- `appId` (optional): Filter by app ID
- `bundleId` (optional): Filter by bundle identifier
- `buildId` (optional): Filter by build ID
- `limit` (optional): Maximum results (default: 100)
- `includeBuilds` (optional): Include build information
- `includeTesters` (optional): Include tester information

#### `get_beta_feedback_screenshot`
Get detailed information about a specific beta feedback screenshot.

**Parameters:**
- `feedbackId` (required): The ID of the feedback
- `includeBuilds` (optional): Include build information
- `includeTesters` (optional): Include tester information
- `downloadScreenshot` (optional): Download the screenshot image (default: true)

---

### 🌍 App Store Version Localization Tools

#### `create_app_store_version`
Create a new app store version for an app.

**Parameters:**
- `appId` (required): The ID of the app
- `platform` (required): `IOS`, `MAC_OS`, `TV_OS`, `VISION_OS`
- `versionString` (required): Version string in format `X.Y` or `X.Y.Z`
- `copyright` (optional): Copyright text for this version
- `releaseType` (optional): `MANUAL`, `AFTER_APPROVAL`, `SCHEDULED`
- `earliestReleaseDate` (optional): ISO 8601 date string (required when `releaseType` is `SCHEDULED`)
- `buildId` (optional): ID of the build to associate with this version

#### `list_app_store_versions`
Get all app store versions for a specific app.

**Parameters:**
- `appId` (required): The ID of the app
- `limit` (optional): Maximum number of versions to return (default: 100, max: 200)
- `filter` (optional): Filter options:
  - `platform`: `IOS`, `MAC_OS`, `TV_OS`, `VISION_OS`
  - `versionString`: Filter by version string (e.g., `1.0.0`)
  - `appVersionState`: Filter by version state (e.g., `READY_FOR_SALE`, `PREPARE_FOR_SUBMISSION`)

#### `list_app_store_version_localizations`
Get all localizations for a specific app store version.

**Parameters:**
- `appStoreVersionId` (required): The ID of the app store version
- `limit` (optional): Maximum number of localizations (default: 100, max: 200)

#### `get_app_store_version_localization`
Get detailed information about a specific localization.

**Parameters:**
- `localizationId` (required): The ID of the localization

#### `update_app_store_version_localization`
Update a specific field in an app store version localization.

**Parameters:**
- `localizationId` (required): The ID of the localization
- `field` (required): `description`, `keywords`, `marketingUrl`, `promotionalText`, `supportUrl`, `whatsNew`
- `value` (required): New value for the field

---

### 🔤 Bundle ID Management Tools

#### `create_bundle_id`
Register a new bundle ID for app development.

**Parameters:**
- `identifier` (required): The bundle ID string (e.g., `com.example.app`)
- `name` (required): A name for the bundle ID
- `platform` (required): `IOS`, `MAC_OS`, or `UNIVERSAL`
- `seedId` (optional): Your team's seed ID

#### `list_bundle_ids`
Find and list bundle IDs registered to your team.

**Parameters:**
- `limit` (optional): Maximum results (default: 100, max: 200)
- `sort` (optional): `name`, `-name`, `platform`, `-platform`, `identifier`, `-identifier`
- `filter` (optional): Filter by `identifier`, `name`, `platform`, or `seedId`
- `include` (optional): `profiles`, `bundleIdCapabilities`, `app`

#### `get_bundle_id_info`
Get detailed information about a specific bundle ID.

**Parameters:**
- `bundleIdId` (required): The ID of the bundle ID
- `include` (optional): Related resources to include
- `fields` (optional): Specific fields to include

#### `enable_bundle_capability`
Enable a capability for a bundle ID.

**Parameters:**
- `bundleIdId` (required): The ID of the bundle ID
- `capabilityType` (required): Type of capability (e.g., `PUSH_NOTIFICATIONS`, `ICLOUD`, `GAME_CENTER`)
- `settings` (optional): Capability-specific settings

#### `disable_bundle_capability`
Disable a capability for a bundle ID.

**Parameters:**
- `capabilityId` (required): The ID of the capability to disable

---

### 📱 Device Management Tools

#### `list_devices`
Get a list of all devices registered to your team.

**Parameters:**
- `limit` (optional): Maximum results (default: 100, max: 200)
- `sort` (optional): `name`, `platform`, `status`, `udid`, `deviceClass`, `model`, `addedDate`
- `filter` (optional): Filter by `name`, `platform`, `status`, `udid`, or `deviceClass` (`APPLE_WATCH`, `IPAD`, `IPHONE`, `IPOD`, `APPLE_TV`, `MAC`, `APPLE_VISION_PRO`)
- `fields` (optional): Specific fields to include

---

### 👤 User Management Tools

#### `list_users`
Get a list of all users on your App Store Connect team.

**Parameters:**
- `limit` (optional): Maximum results (default: 100, max: 200)
- `sort` (optional): `username`, `firstName`, `lastName`, `roles`
- `filter` (optional): Filter by `username` or `roles` (Note: `ACCESS_TO_REPORTS` is deprecated in ASC API 4.3)
- `fields` (optional): Specific fields to include
- `include` (optional): Include `visibleApps` relationship

---

### 📊 Analytics & Reports Tools

#### `create_analytics_report_request`
Create a new analytics report request for an app.

**Parameters:**
- `appId` (required): The app ID
- `accessType` (optional): `ONGOING` or `ONE_TIME_SNAPSHOT` (default: `ONE_TIME_SNAPSHOT`)

#### `list_analytics_reports`
Get available analytics reports for a request.

**Parameters:**
- `reportRequestId` (required): The report request ID
- `limit` (optional): Maximum results (default: 100, max: 200)
- `filter` (optional): Filter by `category`, `name`, or `date`

#### `list_analytics_report_segments`
Get segments for a specific analytics report.

**Parameters:**
- `reportId` (required): The analytics report ID
- `limit` (optional): Maximum results (default: 100, max: 200)

#### `download_analytics_report_segment`
Download data from an analytics report segment.

**Parameters:**
- `segmentUrl` (required): The segment download URL

---

### 💰 Sales & Finance Reports Tools (Requires Vendor Number)

Both tools automatically decompress `application/a-gzip` responses into TSV text using Web Standard `DecompressionStream('gzip')`.

#### `download_sales_report`
Download sales and trends reports.

**Parameters:**
- `reportDate` (required): Date in appropriate format
- `frequency` (optional): `DAILY`, `WEEKLY`, `MONTHLY`, `YEARLY` (default: `MONTHLY`)
- `reportType` (optional): `SALES`, `SUBSCRIPTION`, `SUBSCRIPTION_EVENT`, `SUBSCRIBER`, `NEWSSTAND`, `PREORDER` (default: `SALES`)
- `reportSubType` (optional): `SUMMARY` or `DETAILED` (default: `SUMMARY`)
- `vendorNumber` (optional): Override default vendor number
- `version` (optional): Report version filter (`filter[version]`, e.g., `1_0`, `1_1`)

#### `download_finance_report`
Download finance reports for a specific region.

**Parameters:**
- `reportDate` (required): Report date (`YYYY-MM`)
- `regionCode` (required): Region code (e.g., `Z1` for worldwide)
- `reportType` (required): `FINANCIAL` or `FINANCE_DETAIL`
- `vendorNumber` (optional): Override default vendor number

---

### 🔧 Xcode Development Tools

#### `list_schemes`
List all available schemes in an Xcode project or workspace (available in `stdio` and when `ENABLE_XCODE_TOOLS=true` in Node HTTP; disabled on Cloudflare Workers).

**Parameters:**
- `projectPath` (required): Path to `.xcodeproj` or `.xcworkspace` file

---

## Development

```bash
# Install dependencies
npm install

# Type-check
npm run typecheck

# Build the project
npm run build

# Run tests
npm test

# Start local stdio server
npm start

# Start Node stateless HTTP server
npm run start:http
```

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Related Links
- [MCP v2 Stateless Architecture Guide](docs/mcp-v2-stateless-architecture.md)
- [Model Context Protocol Documentation](https://modelcontextprotocol.io)
- [Cloudflare MCP v2 Blog Post](https://blog.cloudflare.com/mcp-v2)
- [App Store Connect API Documentation](https://developer.apple.com/documentation/appstoreconnectapi)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
