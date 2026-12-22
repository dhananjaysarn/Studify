"""What the database cascade cannot reach when a user is deleted: files on disk and documents in MongoDB
(or the PostgreSQL fallback). Runs for self-service deletion and for deletion from the admin panel."""
import logging

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models.signals import pre_delete
from django.dispatch import receiver

from storage import docstore

log = logging.getLogger("studify")


@receiver(pre_delete, sender=get_user_model())
def erase_outside_the_cascade(sender, instance, **kwargs):
    from documents.models import Document
    from learning.models import PaperItem

    files = [(row.file.storage, row.file.name)
             for rows in (Document.objects.filter(student=instance), PaperItem.objects.filter(owner=instance))
             for row in rows if row.file]
    user_id = instance.pk

    def erase():
        for storage, name in files:
            try:
                storage.delete(name)
            except Exception:  # noqa: BLE001 - one missing file must not stop the rest
                log.warning("Could not delete a file of user %s", user_id)
        docstore.erase_user(user_id)

    transaction.on_commit(erase)
