from odoo.tests.common import TransactionCase, tagged


@tagged("post_install", "-at_install")
class TestWebDarkmodeImprovementsAssets(TransactionCase):
    """Verify bundle registration and Light/Dark Mode asset isolation."""

    def _get_bundle_paths(self, bundle_name):
        return [
            path
            for path, *_ in self.env["ir.asset"]._get_asset_paths(bundle_name, {})
        ]

    def test_module_installed_and_input_scss_in_web_bundle(self):
        module = self.env["ir.module.module"].search(
            [("name", "=", "web_darkmode_improvements")],
            limit=1,
        )
        self.assertTrue(module, "Module web_darkmode_improvements must exist.")
        self.assertEqual(module.state, "installed")

        web_paths = self._get_bundle_paths("web.assets_web")
        expected_shared_scss = (
            "/web_darkmode_improvements/static/src/scss/_variables.scss",
            "/web_darkmode_improvements/static/src/scss/_mixins.scss",
            "/web_darkmode_improvements/static/src/scss/inputs.scss",
        )
        for path in expected_shared_scss:
            self.assertTrue(
                any(p.endswith(path.lstrip("/")) for p in web_paths),
                f"Expected shared input SCSS {path} to be present in web.assets_web.",
            )

        # Dark-only email readability and dark token overrides must NOT leak into Light Mode
        leaked_dark = [
            p
            for p in web_paths
            if "web_darkmode_improvements" in p and p.endswith(".dark.scss")
        ]
        self.assertFalse(
            leaked_dark,
            f"Dark-only SCSS leaked into web.assets_web: {leaked_dark}",
        )

    def test_dark_bundle_contains_dark_variables_and_email_readability(self):
        dark_paths = self._get_bundle_paths("web.assets_web_dark")
        expected_dark_scss = (
            "/web_darkmode_improvements/static/src/scss/_variables.scss",
            "/web_darkmode_improvements/static/src/scss/_mixins.scss",
            "/web_darkmode_improvements/static/src/scss/inputs.scss",
            "/web_darkmode_improvements/static/src/scss/_variables.dark.scss",
            "/web_darkmode_improvements/static/src/scss/email_readability.dark.scss",
        )
        for path in expected_dark_scss:
            self.assertTrue(
                any(p.endswith(path.lstrip("/")) for p in dark_paths),
                f"Expected SCSS asset {path} to be present in web.assets_web_dark.",
            )

    def test_scss_never_leaks_into_print_frontend_or_report_bundles(self):
        """Ensure print, website frontend, and PDF reports stay untouched."""
        isolated_bundles = (
            "web.assets_web_print",
            "web.assets_frontend",
            "web.report_assets_common",
        )
        for bundle_name in isolated_bundles:
            paths = self._get_bundle_paths(bundle_name)
            leaked_scss = [
                p
                for p in paths
                if "web_darkmode_improvements" in p and p.endswith(".scss")
            ]
            self.assertFalse(
                leaked_scss,
                f"Module SCSS leaked into {bundle_name}: {leaked_scss}",
            )

    def test_js_service_registered_in_backend_bundle(self):
        paths = self._get_bundle_paths("web.assets_backend")
        expected_js = (
            "/web_darkmode_improvements/static/src/js/darkmode_color_utils.js",
            "/web_darkmode_improvements/static/src/js/darkmode_email_readability.js",
        )
        for path in expected_js:
            self.assertTrue(
                any(p.endswith(path.lstrip("/")) for p in paths),
                f"Expected JS asset {path} to be present in web.assets_backend.",
            )
