'use strict';

const inquiryDialog = document.createElement('dialog');
inquiryDialog.className = 'weaver-inquiry-dialog';
inquiryDialog.setAttribute('aria-labelledby', 'weaver-inquiry-title');
inquiryDialog.setAttribute('aria-describedby', 'weaver-inquiry-status');
inquiryDialog.innerHTML = `
  <h2 id="weaver-inquiry-title">도입 문의</h2>
  <p id="weaver-inquiry-status">준비 중입니다.</p>
  <form method="dialog"><button autofocus>닫기</button></form>
`;
document.body.append(inquiryDialog);

for (const trigger of document.querySelectorAll('[data-inquiry]')) {
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.addEventListener('click', () => inquiryDialog.showModal());
}
