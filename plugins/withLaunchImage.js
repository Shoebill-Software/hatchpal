const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

/**
 * Copies the launch picture named by `UILaunchScreen` in app.json into the generated iOS project.
 *
 * The picture must match the first frame of `LaunchIntro` (film still at 118 % width). iOS keeps the
 * rendered launch picture under its asset name, even after a reinstall, so give the image set a new
 * name whenever the framing changes. Otherwise a phone can open on the old picture and jump.
 */
function withLaunchImage(config) {
  return withDangerousMod(config, [
    'ios',
    (config) => {
      const { projectRoot, platformProjectRoot, projectName } = config.modRequest;
      const source = path.join(projectRoot, 'assets/brand/launch');
      const catalog = path.join(platformProjectRoot, projectName, 'Images.xcassets');
      fs.cpSync(source, catalog, { recursive: true });
      return config;
    },
  ]);
}

module.exports = withLaunchImage;
