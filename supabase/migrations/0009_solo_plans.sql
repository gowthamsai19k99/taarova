-- Day plans that suit someone travelling alone. The owner can change these in admin.
update public.plans set likes = array_append(likes, 'solo')
where not ('solo' = any(likes)) and slug not in ('manali-family-solang', 'lamadugh-trek', 'kutla-camping');
