# Part of web_darkmode_improvements. See LICENSE file for full copyright and licensing details.
{
    "name": "Dark Mode UI Improvements",
    "version": "19.0.1.0.0",
    "author": "Michael Plöckinger, MPI GmbH",
    "website": "https://mpi-erp.at",
    "license": "OPL-1",
    "category": "Technical/Web",
    "summary": "Improves dark mode readability of incoming HTML emails and visual contrast of editable input fields",
    "description": """
Dark Mode UI Improvements for Odoo 19 Enterprise
=================================================

Extends Odoo 19 Enterprise's native dark mode without modifying core files,
using monkey-patches, or affecting light mode:

* Makes incoming HTML emails in Chatter (both Shadow DOM and rich HTML) as well
  as Helpdesk ticket descriptions and other HTML fields readable in dark mode
  without altering stored HTML in the database or affecting outgoing emails.
* Improves visual contrast and recognizability of editable input fields across
  all Odoo views, dialogs, widgets, search bars, HTML editors, and editable
  list views while keeping readonly fields clearly flat.
    """,
    "depends": ["web_enterprise"],
    "data": [],
    "assets": {
        "web.assets_web_dark": [
            "web_darkmode_improvements/static/src/scss/_variables.dark.scss",
            "web_darkmode_improvements/static/src/scss/_mixins.dark.scss",
            "web_darkmode_improvements/static/src/scss/inputs.dark.scss",
            "web_darkmode_improvements/static/src/scss/email_readability.dark.scss",
        ],
        "web.assets_backend": [
            "web_darkmode_improvements/static/src/js/darkmode_color_utils.js",
            "web_darkmode_improvements/static/src/js/darkmode_email_readability.js",
        ],
        "web.assets_unit_tests": [
            "web_darkmode_improvements/static/tests/darkmode_color_utils.test.js",
        ],
    },
    "installable": True,
    "application": False,
    "auto_install": False,
}
