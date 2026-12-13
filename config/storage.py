import logging

from whitenoise.storage import CompressedManifestStaticFilesStorage

logger = logging.getLogger(__name__)


class FallbackManifestStaticFilesStorage(CompressedManifestStaticFilesStorage):
    """WhiteNoise's compressed manifest storage that never turns a missing
    static file into a server error.

    With the stock storage, `{% static %}` raises ValueError when a file is
    missing from staticfiles.json, which happens when `collectstatic` did not
    run in the build. Django REST Framework's browsable API (the HTML page a
    browser gets from /api/v1/...) loads its CSS that way, so every browser
    request to the API failed with HTTP 500.

    This storage logs the problem and returns the unhashed name instead, so
    the page still renders (unstyled until `collectstatic` runs). When the
    manifest is present, behaviour is unchanged: every lookup finds its
    hashed name first.

    Only the runtime lookup (stored_name) is relaxed. `collectstatic` uses
    _stored_name and stays strict, so a broken reference still fails the
    build.
    """

    # Names already reported, so the log gets one line per file per process.
    _reported_missing = set()

    def stored_name(self, name):
        try:
            return super().stored_name(name)
        except ValueError:
            if name not in self._reported_missing:
                self._reported_missing.add(name)
                logger.error(
                    "Static file %r is missing from the staticfiles "
                    "manifest; serving it unhashed. Run "
                    "'python manage.py collectstatic --noinput' in the build.",
                    name
                )
            return name
