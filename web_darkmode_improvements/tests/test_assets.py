from odoo.tests.common import TransactionCase, tagged


@tagged("post_install", "-at_install")
class TestWebDarkmodeImprovementsAssets(TransactionCase):
    """Verify bundle registration and strict Light/Dark Mode asset isolation."""

    def test_module_installed_and_dark_bundle_contains_scss(self):
        module = self.env["ir.module.module"].search(
            [("name", "=", "web_darkmode_improvements")],
            limit=1,
        )
        self.assertTrue(module, "Module web_darkmode_improvements must exist.")
        self.assertEqual(module.state, "installed")

        dark_files = self.env["ir.qweb"]._get_asset_content("web.assets_web_dark")
        dark_paths = [
            item[0] for item in dark_files if isinstance(item, (list, tuple)) and item
        ]
        # Fallback if _get_asset_content returns a bundle object/bytes across minor revisions
        if not dark_paths:
            bundle = self.env["ir.asset"]._get_asset_paths(
                "web.assets_web_dark", {}
            )
            dark_paths = [path for path, *_ in bundle]

        expected_scss = (
            "/web_darkmode_improvements/static/src/scss/_variables.dark.scss",
            "/web_darkmode_improvements/static/src/scss/_mixins.dark.scss",
            "/web_darkmode_improvements/static/src/scss/inputs.dark.scss",
            "/web_darkmode_improvements/static/src/scss/email_readability.dark.scss",
        )
        for path in expected_scss:
            self.assertTrue(
                any(p.endswith(path.lstrip("/")) for p in dark_paths),
                f"Expected dark SCSS asset {path} to be present in web.assets_web_dark.",
            )

    def test_dark_scss_never_leaks_into_light_or_report_bundles(self):
        """Ensure Light Mode, website frontend, and PDF reports stay untouched."""
        isolated_bundles = (
            "web.assets_web",
            "web.assets_backend",
            "web.assets_frontend",
            "web.report_assets_common",
        )
        for bundle_name in isolated_bundles:
            paths = [
                path
                for path, *_ in self.env["ir.asset"]._get_asset_paths(bundle_name, {})
            ]
            leaked_scss = [
                p
                for p in paths
                if "web_darkmode_improvements" in p and p.endswith(".scss")
            ]
            self.assertFalse(
                leaked_scss,
                f"Dark mode SCSS leaked into {bundle_name}: {leaked_scss}",
            )

    def test_js_service_registered_in_backend_bundle(self):
        paths = [
            path
            for path, *_ in self.env["ir.asset"]._get_asset_paths(
                "web.assets_backend", {}
            )
        ]
        expected_js = (
            "/web_darkmode_improvements/static/src/js/darkmode_color_utils.js",
            "/web_darkmode_improvements/static/src/js/darkmode_email_readability.js",
        )
        for path in expected_js:
            self.assertTrue(
                any(p.endswith(path.lstrip("/")) for p in paths),
                f"Expected JS asset {path} to be present in web.assets_backend.",
            )
